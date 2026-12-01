// Single regression suite. Each section has its own lexical scope.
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
import * as _module17 from '../src/game/gearVisual.ts';
import * as _module18 from '../src/game/interaction.ts';
import * as _module19 from '../src/game/behavior.ts';
import * as _module20 from '../src/game/skillDescriptions.ts';
import * as _module21 from '../src/game/story.ts';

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
 assert.deepEqual(levelProgress(Object.values(XP_REWARDS).reduce((a,b)=>a+b,0)),{level:24,remaining:110,required:500});
});
test('captured beasts start at native level; their next level costs reflect it',()=>{
 for(const id of Object.keys(BEASTS)){const native=BEASTS[id].level,seed=(native-1)*40,p={...initialProgress,beastXp:{[id]:seed}};
  assert.equal(scaledBeast(id,p).level,native);assert.deepEqual(beastLevelProgress(id,p),{level:native,remaining:0,required:40+20*(native-1)});
  p.beastXp[id]+=40+20*(native-1);assert.equal(scaledBeast(id,p).level,native+1);
 }
});
test('AI considers HP, shield and energy instead of a fixed round script',()=>{
 const b=setup('stone');assert.equal(plannedEnemyAction(b),'heavy');b.enemyHp=25;assert.equal(plannedEnemyAction(b),'ward');b.tactics.enemyEnergy=1;assert.equal(plannedEnemyAction(b),'ward');b.tactics.enemy.shield=b.enemy.hp;assert.equal(plannedEnemyAction(b),'attack');
});
test('enemy choice is deterministic, legal and independent of chosen player action',()=>{
 for(const id of Object.keys(ENEMIES))for(let energy=0;energy<=4;energy++){
  const b=setup(id,'aqua');b.tactics.enemyEnergy=energy;
  for(const cds of [{},{skill:1},{heavy:2},{ward:1},{skill:1,heavy:2,ward:1}]){b.tactics.enemyCd=cds;const copy=structuredClone(b),a=plannedEnemyAction(b);assert.equal(plannedEnemyAction(b),a);assert.deepEqual(b,copy);
   const cost={skill:2,heavy:3,ward:1,attack:0,guard:0}[a];assert.ok(cost<=energy);assert.ok(!cds[a]);
  }
 }
 const b=setup('stone');for(const action of ['guard','attack']){const phases=[];act(b,action,p=>phases.push(p));assert.equal(phases.find(p=>p.side==='enemy').action,plannedEnemyAction(b));}
});
test('enemy cooldown and energy remain legal over multiple exchanges',()=>{
 for(const id of Object.keys(ENEMIES)){let b=createBattle(id,100,'basalt');for(let i=0;i<20&&b.status==='active';i++){const t=b.tactics??freshTactics(b),planned=plannedEnemyAction(b),phases=[];const n=act(b,'guard',p=>phases.push(p));const enemy=phases.find(p=>p.side==='enemy');if(enemy&&enemy.action!=='skip')assert.equal(enemy.action,planned);assert.ok(n.tactics.enemyEnergy>=0&&n.tactics.enemyEnergy<=MAX_ENERGY);for(const [k,v] of Object.entries(n.tactics.enemyCd))assert.ok(v>=1&&v<=(k==='heavy'?3:2));b=n;}}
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
const css=readFileSync(new URL('../src/styles/main.scss',import.meta.url),'utf8');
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
 assert.match(app,/\{\(animating\|\|battle\.status==='active'\)\?<><div className="passive-info"/);
 const dock=app.slice(app.indexOf('<div className="actions">'),app.indexOf('</div></>:<div className="result">'));
 assert.equal((dock.match(/<SkillAction\b/g)||[]).length,5); // mapped button supplies two skills
 const disabled=[...dock.matchAll(/disabled=\{([^}]+)\}/g)];
 assert.equal(disabled.length,5);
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
test('bestiary covers each species exactly once and derives habitats from encounters',()=>{assert.equal(BESTIARY_IDS.length,27);assert.deepEqual([...BESTIARY_IDS].sort(),Object.keys(BEASTS).sort());assert.match(habitat('aqua'),/Стартовый/);assert.match(habitat('moss'),/Поляна/);assert.match(habitat('moon'),/лес/);assert.match(habitat('aether'),/этаж 10/);});
test('unknown entries cannot be found by name, element or rarity',()=>{assert.equal(filterBestiary(initialProgress,all).length,27);assert.deepEqual(filterBestiary(initialProgress,{...all,state:'known'}),['aqua']);assert.equal(filterBestiary(initialProgress,{...all,state:'unknown'}).length,26);assert.deepEqual(filterBestiary(initialProgress,{...all,query:'Аэрион'}),[]);assert.deepEqual(filterBestiary(initialProgress,{...all,rarity:'Мифический'}),[]);assert.deepEqual(filterBestiary(initialProgress,{...all,element:'fire'}),[]);});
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
  for(const s of model.skills){assert.equal(s.name,MOVES[id][s.key].name);assert.ok(s.summary.length);assert.equal(s.cost,s.key==='skill'?SKILL_COST:EXTRA_RULES[s.key].cost);assert.equal(s.cd,s.key==='skill'?SKILL_COOLDOWN:EXTRA_RULES[s.key].cd);}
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
 const src=n=>readFileSync(new URL('../src/'+n,import.meta.url),'utf8');const card=src('components/BeastCard.tsx'),reveal=src('components/CardReveal.tsx'),app=src('App.tsx'),css=src('styles/main.scss');assert.match(card,/beast\.attack/);assert.match(card,/beast\.defense/);assert.match(card,/beast\.hp/);assert.match(src('components/Collection.tsx'),/<BeastCard/);assert.match(reveal,/<BeastCard/);assert.match(reveal,/\.showModal\(\)/);assert.match(app,/pendingCard\(progress,battle,animating\).*onContinue=\{leaveBattle\}/);assert.match(css,/prefers-reduced-motion:reduce/);assert.match(src('components/SkillHint.tsx'),/closest\('dialog'\)\?\?document\.body/);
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
test('city is safe, NPCs are reachable, buildings have collision',()=>{assert.deepEqual(encountersFor('city'),[]);for(const n of CITY_NPCS){assert.equal(nearestCityNpc(n).id,n.id);assert.ok(freePoint(n,'city'));assert.equal(freePoint({x:n.bx,z:n.bz},'city'),false);}assert.equal(nearestCityNpc(CITY_START),null);let p={x:-6,z:-3};for(let i=0;i<80;i++)p=movePlayer(p,-1,0,.05,5,'city');assert.ok(p.x>-8);});
test('companion can follow in city without entering buildings',()=>{let p=companionTarget(CITY_START,'city');let h={x:0,z:-5};for(let i=0;i<120;i++)p=followCompanion(p,h,.05,'city');assert.ok(freePoint(p,'city'));assert.ok(Math.hypot(p.x-h.x,p.z-h.z)<2.5);});
test('city position survives save, invalid coordinates recover to city spawn, battles rejected in city',()=>{const s=freshSnapshot('clearing');s.zone='city';s.position={x:2,z:5};assert.deepEqual(decodeSave(encodeSave(s)),s);s.position={x:100,z:100};assert.deepEqual(decodeSave(encodeSave(s)).position,CITY_START);s.battle=createBattle('moss');assert.throws(()=>decodeSave(encodeSave(s)));});
test('schema 3 preserves individual progression and current battle with a rollback backup',()=>{const s=freshSnapshot('clearing');s.battle=act(createBattle('ember',s.progress,s.team,s.health),'skill');const raw=JSON.stringify({schema:3,...s});const loaded=decodeSave(raw);assert.deepEqual(loaded,s);const m=new Map([[SAVE_KEY,raw]]);assert.ok(writeSave({getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,v)},loaded));assert.equal(m.get(SAVE_KEY+'.v0.0.10-backup'),raw);assert.equal(JSON.parse(m.get(SAVE_KEY)).schema,19);});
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
test('schema 10 with expanded gear, potions and progress migrates with original backup',()=>{const s=freshSnapshot('clearing');for(const id of ['moss','ember','spark','stone','gale','fern','moon']){s.progress=claimVictory(s.progress,act({...createBattle(id,s.progress),enemyHp:1},'attack'));s.bag=rewardTrophy(s.bag,id);}for(const [id,count] of Object.entries(RECIPES.hammer.cost))for(let i=0;i<count;i++)s.bag=trade(s.bag,s.progress,id,'buy',true);s.bag=craft(s.bag,'hammer',FORGE);s.bag=equip(s.bag,'aqua','hammer',s.progress.cards);for(let i=0;i<2;i++)s.bag=trade(s.bag,s.progress,'herb','buy',true);s.bag=brewPotion(s.bag,true,false);const raw=JSON.stringify({schema:10,...s});const loaded=decodeSave(raw);assert.deepEqual(loaded,s);const m=new Map([[SAVE_KEY,raw]]);assert.ok(writeSave({getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,v)},loaded));assert.equal(m.get(SAVE_KEY+'.v0.0.18-backup'),raw);loaded.zone='city2';loaded.position=CITY2_START;assert.equal(goldBalance(decodeSave(encodeSave(loaded)).bag,loaded.progress),goldBalance(s.bag,s.progress));});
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
function win(s,id){let b=createBattle(id,s.progress,s.team,s.health,s.bag.equipment);b.tactics=freshTactics(b);b.tactics.enemyEnergy=0;b=act({...b,enemyHp:1},'attack');if(id==='basalt')b=act(b,'attack');assert.equal(b.status,'victory');s.progress=claimVictory(s.progress,b);s.bag=rewardTrophy(s.bag,id);s.cleared.push(id);}
test('collection filters combine without mutation and sorting by level/name works',()=>{const p={...freshSnapshot().progress,cards:['aqua','moss','ember','basalt','tide']};const before=[...p.cards];assert.deepEqual(filterCollection(p,['aqua','tide'],{...f,element:'water',teamOnly:true}),['aqua','tide']);assert.deepEqual(filterCollection(p,[],{...f,rarity:'Легендарный',query:' ДРАКОН '}),['basalt']);assert.deepEqual(filterCollection(p,[],{...f,sort:'level'}).slice(0,2),['tide','basalt']);assert.deepEqual(filterCollection(p,[],{...f,query:'нет такого'}),[]);assert.deepEqual(p.cards,before);});
test('collection can equip anywhere outside battle and transfer only explicitly, no duplicate items',()=>{const s=ready();let b=changeCollectionGear(s.bag,s.progress.cards,'aqua','claws',false);assert.equal(wearer(b.equipment,'claws'),'aqua');assert.equal(changeCollectionGear(b,s.progress.cards,'moss','claws',false),b);assert.equal(changeCollectionGear(b,s.progress.cards,'moss','claws',true,true),b);assert.equal(changeCollectionGear(b,s.progress.cards,'quartz','claws',false,true),b);const moved=changeCollectionGear(b,s.progress.cards,'moss','claws',false,true);assert.equal(wearer(moved.equipment,'claws'),'moss');assert.equal(moved.equipment.aqua.weapon,undefined);assert.ok(weaponSkill(moved.equipment.moss));assert.equal(removeCollectionGear(moved,s.progress.cards,'moss','weapon',true),moved);s.bag=removeCollectionGear(moved,s.progress.cards,'moss','weapon',false);assert.equal(wearer(s.bag.equipment,'claws'),undefined);assert.deepEqual(decodeSave(encodeSave(s)),s);});
test('floors seven/eight require permanent clears; safe two-way transitions and encounters',()=>{const s=ready();assert.ok(seventhFloorUnlocked(s.progress.defeated));assert.ok(!eighthFloorUnlocked(s.progress.defeated));assert.equal(travelDestination(TOWER_ASCENT,'tower6',true,true,true,true,true,true,false),null);for(const [a,b,es] of [['tower6','tower7',TOWER7_ENCOUNTERS],['tower7','tower8',TOWER8_ENCOUNTERS]]){const up=travelDestination(TOWER_ASCENT,a,true,true,true,true,true,true,true,true),down=travelDestination(TOWER_EXIT,b,true,true,true,true,true,true,true,true);assert.deepEqual(up,{zone:b,position:TOWER2_START});assert.deepEqual(down,{zone:a,position:TOWER_RETURN});for(const d of [up,down]){assert.ok(freePoint(d.position,d.zone));assert.equal(gateFor(d.position,d.zone),null);}for(const e of es){assert.ok(freePoint(e,b));assert.equal(nearestEncounter(e,[],b).id,e.id);win(s,e.id);}s.zone=b;s.position={...TOWER2_START};assert.deepEqual(decodeSave(encodeSave(s)),s);}assert.ok(eighthFloorUnlocked(s.progress.defeated));assert.equal(gateFor(TOWER_ASCENT,'tower8'),'tower9');assert.equal(travelDestination(TOWER_ASCENT,'tower8',true,true,true,true,true,true,true,true,false),null);});
test('V0.0.27 save backed up before new floors, exact restore and new cards persist',()=>{const s=ready();s.zone='tower6';s.position={...TOWER2_START};const raw=JSON.stringify({schema:13,...s}),m=new Map([[SAVE_KEY,raw]]),port={getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,v)};for(const e of TOWER7_ENCOUNTERS)win(s,e.id);s.zone='tower8';assert.ok(writeSave(port,s));assert.equal(m.get(SAVE_KEY+'.v0.0.27-backup'),raw);assert.deepEqual(decodeSave(m.get(SAVE_KEY)),s);assert.ok(writeSave(port,s));assert.equal(m.get(SAVE_KEY+'.v0.0.27-backup'),raw);const invalid=freshSnapshot();invalid.zone='tower8';assert.throws(()=>decodeSave(encodeSave(invalid)));});
const setup=(id,hp)=>{const b=createBattle('stone',0,id,hp===undefined?{}:{[id]:hp});b.tactics=freshTactics(b);b.tactics.enemyEnergy=0;return b;};
test('quartz gains shield after breaking an enemy shield',()=>{const b=setup('quartz');b.tactics.enemy.shield=1;const n=act(b,'attack');assert.ok(n.log.some(x=>x.includes('Кварцевый отзвук')));assert.ok(n.tactics.allies.quartz.shield>0);});
test('harpy bonus hit against already bleeding enemy',()=>{const b=setup('harpy');b.tactics.enemy.bleed=2;const n=act(b,'attack');assert.ok(n.log.some(x=>x.includes('Запах крови')));});
test('scarab recovers energy once when hit at zero',()=>{const b=setup('scarab');b.energy=2;b.team[0].energy=2;b.enemyHp=b.enemy.hp=1000;const n=act(b,'skill');assert.ok(n.log.some(x=>x.includes('Аварийный заряд')));assert.equal(n.energy,2);assert.ok(n.tactics.allies.scarab.used);});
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
test('all 27 beasts have distinct names, three innate moves, one event-based passive',()=>{assert.equal(Object.keys(MOVES).length,27);assert.equal(new Set(Object.values(PASSIVES).map(p=>p.name)).size,27);assert.equal(new Set(Object.values(MOVES).flatMap(m=>Object.values(m).map(x=>x.name))).size,81);for(const id of Object.keys(BEASTS))assert.deepEqual(Object.keys(MOVES[id]),['skill','heavy','ward']);});
test('aqua third innate move heals, does not heal on weapon or ordinary attack',()=>{let b=setup('aqua','stone',0,40);state(b).count=2;const n=act(b,'skill');assert.equal(state(n).count,0);log(n,'Живой источник');log(n,'+7 HP');assert.equal(state(act(b,'attack')).count,2);assert.equal(state(b).count,2);});
test('moss guard sets regen, heals at the start of next own turn',()=>{let b=setup('moss','moss',0,25);b=act(b,'guard');assert.equal(state(b).regen,2);b=act(b,'attack');assert.equal(state(b).regen,1);log(b,'+3 HP');});
test('ember low HP boosts exactly one direct attack',()=>{const b=setup('ember','stone',0,20);const n=act(b,'attack');assert.equal(n.enemyHp,b.enemyHp-Math.round(damage(b.ally,b.enemy)*1.4));assert.equal(state(n).used,true);log(n,'Последняя искра');});
test('wisp three distinct moves release a rune blast; repeating one does not',()=>{let b=setup('wisp');state(b).mask=3;let n=act(b,'ward');assert.equal(state(n).mask,0);log(n,'Рунная цепь');n=act(b,'skill');assert.equal(state(n).mask,3);});
test('sentinel reflects absorbed damage, never recursively triggers reflect',()=>{let b=setup('sentinel','stone');const n=act(b,'ward');assert.ok(state(n).shield<Math.round(b.ally.hp*.25));assert.ok(n.enemyHp<b.enemyHp);log(n,'Преломление');});
test('spark overload consumes third charge and shield contact creates charge',()=>{let b=setup('spark','stone');state(b).charge=2;let n=act(b,'skill');assert.equal(state(n).charge,0);log(n,'Перегрузка');b=setup('spark','stone');n=act(b,'ward');assert.equal(state(n).charge,2);});
test('stone threshold shield is single-use',()=>{let b=setup('stone','basalt',0,62);b.tactics.enemyEnergy=0;let n=act(b,'attack');assert.equal(state(n).used,true);assert.equal(state(n).shield,25);log(n,'Каменное ядро');});
test('gale voluntary switch is free exactly once',()=>{let b=createBattle('stone',0,['gale','aqua']);b=switchBeast(b,'aqua');assert.equal(b.turn,1);assert.equal(b.allyHp,84);assert.equal(b.tactics.allies.gale.used,true);b=switchBeast(b,'gale');const n=switchBeast(b,'aqua');assert.equal(n.turn,b.turn+1);});
test('fern reacts to direct contact after ward, applying weakness',()=>{const b=setup('fern','stone');const n=act(b,'ward');assert.equal(n.tactics.enemy.weak,1);assert.equal(state(n).ready,false);log(n,'Живые корни');});
test('moon heals only on actual direct HP damage below threshold',()=>{let b=setup('moon','stone',0,50);let n=act(b,'attack');log(n,'Лунный резонанс');b=setup('moon','stone',0,50);b.tactics.enemy.shield=125;n=act(b,'attack');assert.ok(!n.log.some(x=>x.includes('Лунный резонанс')));});
test('obsidian counter is armed by guard, not an ordinary attack',()=>{const b=setup('obsidian','stone');const n=act(b,'guard');log(n,'Чёрное зеркало');assert.ok(n.enemyHp<b.enemyHp);assert.equal(act(b,'attack').log.some(x=>x.includes('Чёрное зеркало')),false);});
test('storm third innate hit drains actual enemy energy',()=>{let b=setup('storm','stone');state(b).count=2;b.tactics.enemyEnergy=2;const n=act(b,'skill');assert.equal(n.tactics.enemyEnergy,1);assert.equal(state(n).count,0);log(n,'Разряд нервов');});
test('frost skips an enemy action; immunity prevents repeated freezing',()=>{let b=setup('frost','basalt');state(b).count=1;let n=act(b,'skill');assert.equal(n.allyHp,b.allyHp);assert.equal(n.tactics.enemy.freeze,0);assert.equal(n.tactics.enemy.freezeLock,2);log(n,'пропускает действие');state(n).count=1;n.team[0].energy=4;n.energy=4;const next=act(n,'heavy');assert.ok(next.allyHp<n.allyHp);assert.equal(next.tactics.enemy.freezeLock,1);});
test('glacier shield on switch only once; forced replacement cannot grant shield',()=>{let b=createBattle('stone',0,['glacier','aqua']);let n=switchBeast(b,'aqua');assert.equal(n.tactics.allies.glacier.used,true);log(n,'Северное крыло');b=createBattle('stone',0,['glacier','aqua'],{glacier:1});n=act(b,'attack');assert.equal(n.allyHp,0);n=switchBeast(n,'aqua');assert.equal(n.tactics.allies.aqua.shield,0);});
test('cinder retaliation burns attacker without refreshing itself',()=>{const b=setup('cinder','stone');const n=act(b,'guard');assert.equal(n.tactics.enemy.burn,2);log(n,'Расплавленная кровь');});
test('basalt survives lethal once, second lethal defeats; enemy also survives first hit',()=>{let b=setup('basalt','cinder',0,1);let n=act(b,'guard');assert.equal(n.allyHp,1);assert.equal(state(n).used,true);n=act(n,'guard');assert.equal(n.status,'defeat');b=setup('aqua','basalt');b.enemyHp=1;n=act(b,'attack');assert.equal(n.enemyHp,1);assert.equal(n.tactics.enemy.used,true);});
test('burn and bleed tick only own turn, bypass shield; reserve pauses effects',()=>{let b=createBattle('stone',0,['aqua','moss']);b.tactics=freshTactics(b);state(b).burn=2;state(b).bleed=2;state(b).shield=84;const n=act(b,'guard');assert.equal(n.allyHp,77);assert.equal(state(n).burn,1);assert.equal(state(n).bleed,1);const sw=switchBeast(b,'moss');assert.equal(sw.tactics.allies.aqua.burn,2);assert.equal(sw.team[0].hp,84);});
test('frozen ally skips without spending energy or starting cooldown',()=>{let b=setup('aqua','stone');state(b).freeze=1;state(b).freezeLock=3;const n=act(b,'heavy');assert.equal(n.energy,4);assert.equal(n.team[0].extraCooldowns,undefined);assert.equal(state(n).freeze,0);});
test('enemy intent uses available energy and enemy guard persists to next exchange',()=>{let b=setup('aqua','moss');b.turn=4;b.enemyHp=25;b.tactics.enemyEnergy=2;assert.equal(plannedEnemyAction(b),'guard');let n=act(b,'guard');assert.equal(n.tactics.enemy.guarded,true);const hp=n.enemyHp;const next=act(n,'attack');assert.equal(next.enemyHp,hp-damage(n.ally,n.enemy,1,false,true)+Math.round(n.enemy.hp*.06));});
test('schema 13 saves effects and enemy resource, rejects malformed counters and backs up v20',()=>{const s=freshSnapshot('clearing');s.battle=act(createBattle('stone'),'heavy');assert.deepEqual(decodeSave(encodeSave(s)),s);const bad=structuredClone(s);bad.battle.tactics.allies.aqua.charge=99;assert.throws(()=>decodeSave(encodeSave(bad)));const old=structuredClone(s);delete old.battle.tactics;const raw=JSON.stringify({schema:12,...old});assert.deepEqual(decodeSave(raw),old);const m=new Map([[SAVE_KEY,raw]]);assert.ok(writeSave({getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,v)},s));assert.equal(m.get(SAVE_KEY+'.v0.0.20-backup'),raw);});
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
test('gold starts at 30 and first victories award gold exactly once',()=>{const s=freshSnapshot('clearing');assert.equal(goldBalance(s.bag,s.progress),START_GOLD);const win=act({...createBattle('moss'),enemyHp:1},'attack');s.progress=claimVictory(s.progress,win);s.bag=rewardTrophy(s.bag,'moss');assert.equal(goldBalance(s.bag,s.progress),START_GOLD+goldReward('moss'));assert.equal(claimVictory(s.progress,win),s.progress);assert.deepEqual(roundtrip(s),s);});
test('trade is limited to merchant, positive balance and available stock',()=>{const s=freshSnapshot('clearing'),b=s.bag;assert.equal(trade(b,s.progress,'wood','buy',false),b);assert.equal(trade(b,s.progress,'ore','sell',true),b);assert.equal(trade(b,s.progress,'mossEssence','buy',true),b);for(let i=0;i<3;i++)s.bag=trade(s.bag,s.progress,'ore','buy',true);assert.equal(goldBalance(s.bag,s.progress),0);assert.equal(s.bag.items.ore,3);assert.equal(trade(s.bag,s.progress,'wood','buy',true),s.bag);});
test('purchases and sales reconcile and cannot make gold by buy/sell loops',()=>{const s=freshSnapshot('clearing');s.bag=trade(s.bag,s.progress,'wood','buy',true);assert.equal(goldBalance(s.bag,s.progress),24);s.bag=trade(s.bag,s.progress,'wood','sell',true);assert.equal(goldBalance(s.bag,s.progress),27);assert.equal(s.bag.items.wood,0);assert.deepEqual(roundtrip(s),s);});
test('bought materials can be crafted, sold materials cannot be reused',()=>{const s=freshSnapshot('clearing');s.bag=trade(s.bag,s.progress,'wood','buy',true);s.bag=trade(s.bag,s.progress,'wood','buy',true);s.bag=trade(s.bag,s.progress,'ore','buy',true);s.bag=craft(s.bag,'claws',FORGE);assert.deepEqual(s.bag.crafted,['claws']);assert.equal(goldBalance(s.bag,s.progress),8);assert.deepEqual(roundtrip(s),s);assert.equal(trade(s.bag,s.progress,'wood','sell',true),s.bag);});
test('potion restores 40 percent max HP rounded up, consumes one and persists',()=>{const s=freshSnapshot('clearing');s.health={aqua:1};s.bag=trade(s.bag,s.progress,'potion','buy',true);const max=scaledBeast('aqua',s.progress).hp;assert.equal(potionCount(s.bag),1);assert.equal(goldBalance(s.bag,s.progress),START_GOLD-POTION_PRICE);Object.assign(s,usePotion(s.bag,s.progress,s.health,'aqua',false));assert.equal(s.health.aqua,1+Math.ceil(max*.4));assert.equal(potionCount(s.bag),0);assert.deepEqual(roundtrip(s),s);});
test('potions cannot be consumed in battle, at full HP, on knocked out or unowned beasts',()=>{const s=freshSnapshot('clearing');s.bag=trade(s.bag,s.progress,'potion','buy',true);for(const [hp,id,inBattle] of [[1,'aqua',true],[0,'aqua',false],[undefined,'aqua',false],[1,'moss',false]]){const health=hp===undefined?{}:{aqua:hp};const r=usePotion(s.bag,s.progress,health,id,inBattle);assert.equal(r.bag,s.bag);assert.equal(r.health,health);}s.health={aqua:scaledBeast('aqua',s.progress).hp-1};Object.assign(s,usePotion(s.bag,s.progress,s.health,'aqua',false));assert.equal(s.health.aqua,scaledBeast('aqua',s.progress).hp);});
test('potion resale and invalid economy ledger rejection',()=>{const s=freshSnapshot('clearing');s.bag=trade(s.bag,s.progress,'potion','buy',true);s.bag=trade(s.bag,s.progress,'potion','sell',true);assert.equal(potionCount(s.bag),0);assert.equal(goldBalance(s.bag,s.progress),24);assert.deepEqual(roundtrip(s),s);s.bag.economy.used=1;assert.throws(()=>roundtrip(s));s.bag.economy={bought:{ore:100},sold:{},used:0};s.bag.items.ore=100;assert.throws(()=>roundtrip(s));});
test('schema 6 progress gets retroactive gold and exact rollback backup',()=>{const s=freshSnapshot('clearing');for(const id of ['moss','ember','wisp','sentinel','obsidian','storm']){const win=act({...createBattle(id,s.progress),enemyHp:1},'attack');s.progress=claimVictory(s.progress,win);s.bag=rewardTrophy(s.bag,id);s.cleared.push(id);}for(const r of RESOURCES)s.bag=gather(s.bag,r.id,r);s.bag=craft(s.bag,'claws',FORGE);s.zone='tower2';s.position={x:0,z:9};const raw=JSON.stringify({schema:6,...s});const loaded=decodeSave(raw);assert.deepEqual(loaded,s);assert.equal(goldBalance(loaded.bag,loaded.progress),START_GOLD+s.progress.xp/2);const m=new Map([[SAVE_KEY,raw]]);assert.ok(writeSave({getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,v)},loaded));assert.equal(m.get(SAVE_KEY+'.v0.0.13-backup'),raw);assert.equal(JSON.parse(m.get(SAVE_KEY)).schema,SAVE_SCHEMA);});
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
test('optional new creatures are accessible, grant cards and do not gate the tower',()=>{let p=initialProgress;for(const e of EXTRA_ENCOUNTERS){assert.ok(freePoint(e,'clearing'));assert.equal(nearestEncounter(e,[])?.id,e.id);assert.equal(nearestEncounter(e,[e.id]),null);const win=act({...createBattle(e.id,100),enemyHp:1},'attack');p=claimVictory(p,win);assert.ok(p.cards.includes(e.id));assert.equal(claimVictory(p,win),p);assert.equal(createBattle('moss',p.xp,e.id).ally.id,e.id);}assert.equal(p.cards.length,4);assert.ok(towerUnlocked(['moss','ember'],['claws']));});
test('three innate active skills have independent cooldowns',()=>{for(const id of Object.keys(BEASTS))assert.equal(new Set(EXTRA_SKILLS.map(k=>extraName(id,k))).size,2);let b=createBattle('stone',0);b=act(b,'ward');assert.equal(b.energy,3);assert.equal(extraCooldown(b.team[0],'ward'),2);assert.equal(act(b,'ward'),b);b=act(b,'heavy');assert.equal(b.energy,0);assert.equal(extraCooldown(b.team[0],'ward'),1);assert.equal(extraCooldown(b.team[0],'heavy'),3);assert.equal(act(b,'ward'),b);assert.equal(b.cooldown,0);});
test('ward damages and reduces retaliation without healing',()=>{const b=createBattle('stone');b.tactics={allies:{aqua:emptyCombat()},enemy:emptyCombat(),enemyEnergy:0,enemyCd:{}};const w=act(b,'ward');assert.equal(w.enemyHp,b.enemyHp-damage(b.ally,b.enemy,EXTRA_RULES.ward.power,true));assert.equal(w.allyHp,b.allyHp-damage(b.enemy,b.ally,1,false,true));assert.equal(w.energy,3);});
test('extra cooldowns tick in reserve and are not shared',()=>{let b=createBattle('stone',0,['aqua','ember']);b=act(b,'heavy');b=switchBeast(b,'ember');assert.equal(extraCooldown(b.team[0],'heavy'),2);assert.equal(extraCooldown(b.team[1],'heavy'),0);});
test('schema 1 save and active battle migrate with no data loss',()=>{const s=freshSnapshot('clearing');s.battle=act(createBattle('moss'),'skill');const raw=JSON.stringify({schema:1,...s});assert.deepEqual(decodeSave(raw),s);const m=new Map([[SAVE_KEY,raw]]);const port={getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,v)};assert.equal(writeSave(port,s),true);assert.equal(m.get(SAVE_KEY+'.v0.0.8-backup'),raw);assert.deepEqual(loadSave(port).snapshot,s);assert.equal(JSON.parse(m.get(SAVE_KEY)).schema,19);});
test('new battle actions and cooldowns survive save, invalid cooldown rejected',()=>{const s=freshSnapshot('clearing');s.battle=act(createBattle('stone'),'heavy');assert.deepEqual(decodeSave(encodeSave(s)),s);s.battle.team[0].extraCooldowns.heavy=99;assert.throws(()=>decodeSave(encodeSave(s)));});
test('new collected beasts, rewards and health survive save',()=>{const s=freshSnapshot('clearing');const win=act({...createBattle('spark'),enemyHp:1},'ward');s.progress=claimVictory(s.progress,win);s.team=['spark','aqua'];s.cleared=['spark'];s.health={spark:25};assert.deepEqual(decodeSave(encodeSave(s)),s);});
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
test('Gear V2: upgrade applies to cards, equipped beast and active battle across save reload',()=>{const s=prepared();s.bag=upgradeGear(s.bag,'runeblade',FORGE);s.bag=equip(s.bag,'aqua','runeblade',s.progress.cards);const expected=withGear(scaledBeast('aqua',s.progress),s.bag.equipment.aqua,s.bag.gearUpgrades);assert.equal(expected.attack,scaledBeast('aqua',s.progress).attack+13);assert.equal(cardPresentation('aqua',s.progress,s.bag.equipment.aqua,s.bag.gearUpgrades).beast.attack,expected.attack);s.zone='clearing';s.position=freshSnapshot('clearing').position;s.battle=act(createBattle('stone',s.progress,s.team,{},s.bag.equipment,s.bag.gearUpgrades),'guard');assert.equal(s.battle.ally.attack,expected.attack);assert.deepEqual(decodeSave(encodeSave(s)),s);});
test('Gear V2: reject upgrade tampering, preserve original schema 16 slot',()=>{const s=prepared(),raw=JSON.stringify({schema:16,...s}),m=new Map([[PRE_GEAR_SAVE_KEY,raw]]),port={getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,v)};assert.deepEqual(loadSave(port).snapshot,s);s.bag=upgradeGear(s.bag,'runeblade',FORGE);assert.ok(writeSave(port,s));assert.equal(m.get(PRE_GEAR_SAVE_KEY),raw);assert.deepEqual(decodeSave(m.get(SAVE_KEY)),s);for(const bad of [{runeblade:3},{runeblade:0},{armor:1},{runeblade:2}]){const tampered=structuredClone(s);tampered.bag.gearUpgrades=bad;assert.throws(()=>decodeSave(encodeSave(tampered)));}});
}

// ===== equipment =====
{
const {test} = _module0;
const assert = _module1.default;
const {FORGE,FORGE_RANGE,RECIPES,atForge,canCraft,craft,equip,unequip,wearer,withGear} = _module7;
const {emptyBag,gather,RESOURCES,rewardTrophy,itemCount} = _module4;
const {BEASTS,createBattle,act,scaledBeast} = _module6;
const {CITY_OBSTACLES,START,movePlayer} = _module14;
function full(){let b=emptyBag();for(const r of RESOURCES)b=gather(b,r.id,r);return rewardTrophy(rewardTrophy(b,'moss'),'ember');}
test('forge is accessible, distinct from clearing spawn, and anvil collides',()=>{assert.equal(atForge(FORGE),true);assert.equal(atForge(START),false);assert.equal(atForge({x:FORGE.x+FORGE_RANGE+.01,z:FORGE.z}),false);assert.ok(CITY_OBSTACLES.every(o=>Math.hypot(FORGE.x-o.x,FORGE.z-o.z)>o.radius+.42));const pos={x:7,z:7.8};assert.equal(movePlayer(pos,0,1,.05,5,'city').z,pos.z);});
test('craft requires enough materials and forge proximity',()=>{const a=emptyBag(),b=full();assert.equal(canCraft(a,'claws'),false);assert.equal(craft(a,'claws',FORGE),a);assert.equal(craft(b,'claws',START),b);assert.equal(craft(b,'bad',FORGE),b);});
test('craft consumes materials once atomically and never mutates old bag',()=>{const a=full(),b=craft(a,'claws',FORGE);assert.equal(itemCount(a),16);assert.equal(itemCount(b),13);assert.equal(b.items.wood,4);assert.equal(b.items.ore,3);assert.deepEqual(b.crafted,['claws']);assert.equal(craft(b,'claws',FORGE),b);assert.deepEqual(a.crafted,[]);});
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
test('five additional recipes have unique slots, consume resources and cannot duplicate',()=>{let b={...emptyBag(),items:{wood:30,ore:30,herb:30}};for(const id of ['fang','hammer','mail','prism','pendant']){const old=b;b=craft(b,id,FORGE);assert.notEqual(b,old);for(const [k,n] of Object.entries(RECIPES[id].cost))assert.equal(b.items[k]??0,old.items[k]-n);assert.equal(craft(b,id,FORGE),b);}assert.equal(Object.keys(RECIPES).length,13);});
test('replacing weapon frees previous item and preserves ownership',()=>{let b={...emptyBag(),crafted:['claws','fang','hammer']};b=equip(b,'aqua','claws',['aqua','moss']);b=equip(b,'aqua','fang',['aqua','moss']);assert.equal(wearer(b.equipment,'claws'),undefined);assert.equal(wearer(b.equipment,'fang'),'aqua');assert.equal(equip(b,'moss','fang',['aqua','moss']),b);b=equip(b,'moss','claws',['aqua','moss']);assert.equal(wearer(b.equipment,'claws'),'moss');});
for(const id of ['claws','fang','hammer'])test(`${id} weapon uses its own energy, cooldown and name`,()=>{const gear={weapon:id},rule=weaponSkill(gear);const b=createBattle('storm',0,'aqua',{}, {aqua:gear});const next=act(b,'weapon');assert.equal(next.energy,b.energy-rule.cost);assert.equal(extraCooldown(next.team[0],'weapon'),rule.cd);assert.ok(next.log.some(line=>line.startsWith(rule.name)));assert.ok(next.enemyHp<b.enemyHp);assert.equal(act(next,'weapon'),next);assert.equal(hasWeaponSkill(createBattle('storm').ally),false);});
test('new armor, prism and pendant provide distinct stat bonuses',()=>{const b=scaledBeast('aqua',0);const next=withGear(b,{armor:'mail',crystal:'prism',accessory:'pendant',weapon:'hammer'});assert.equal(next.attack,b.attack+16);assert.equal(next.defense,b.defense+11);assert.equal(next.hp,b.hp);});
function funded(){const s=freshSnapshot('clearing');for(const id of ['moss','ember','spark','stone','gale','fern','moon']){s.progress=claimVictory(s.progress,act({...createBattle(id,s.progress),enemyHp:1},'attack'));s.bag=rewardTrophy(s.bag,id);}return s;}
test('schema 9 with brewed potion migrates and exact rollback is saved',()=>{const s=funded();for(let i=0;i<2;i++)s.bag=trade(s.bag,s.progress,'herb','buy',true);s.bag=brewPotion(s.bag,true,false);const raw=JSON.stringify({schema:9,...s});assert.deepEqual(decodeSave(raw),s);const m=new Map([[SAVE_KEY,raw]]);assert.ok(writeSave({getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,v)},s));assert.equal(m.get(SAVE_KEY+'.v0.0.17-backup'),raw);});
test('new weapon and three-round cooldown survive active battle save',()=>{const s=funded();for(const [id,count] of Object.entries(RECIPES.hammer.cost))for(let i=0;i<count;i++)s.bag=trade(s.bag,s.progress,id,'buy',true);s.bag=craft(s.bag,'hammer',FORGE);s.bag=equip(s.bag,'aqua','hammer',s.progress.cards);s.battle=act(createBattle('ember',s.progress,s.team,{},s.bag.equipment),'weapon');assert.equal(extraCooldown(s.battle.team[0],'weapon'),3);assert.deepEqual(decodeSave(encodeSave(s)),s);});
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
test('new creatures have distinct passive and skills, one-time cards and individual XP',()=>{let p=freshSnapshot('clearing').progress;for(const e of FOREST_ENCOUNTERS){assert.equal(BEASTS[e.id].level,e.level);assert.ok(PASSIVES[e.id]);assert.notEqual(extraName(e.id,'heavy'),extraName(e.id,'ward'));const b=createBattle(e.id,p,['aqua']);const win=act({...b,enemyHp:1},'attack');assert.equal(win.status,'victory');const prior=p.xp;p=claimVictory(p,win);assert.equal(p.xp,prior+XP_REWARDS[e.id]);assert.equal(p.beastXp[e.id],(e.level-1)*40);assert.equal(claimVictory(p,win),p);assert.ok(p.cards.includes(e.id));}});
test('forest save position and battle roundtrip and invalid position recovers to spawn',()=>{const s=freshSnapshot('clearing');s.zone='forest';s.position={x:-5,z:-9};s.battle=act(createBattle('fern',s.progress,s.team),'ward');assert.deepEqual(decodeSave(encodeSave(s)),s);s.position={x:100,z:200};assert.deepEqual(decodeSave(encodeSave(s)).position,FOREST_START);s.battle=createBattle('moss');assert.throws(()=>decodeSave(encodeSave(s)));});
test('schema 4 city and active battle migrate with exact original backup',()=>{for(const zone of ['city','clearing']){const s=freshSnapshot('clearing');s.zone=zone;if(zone==='city')s.position={x:0,z:-14};else s.battle=act(createBattle('ember',s.progress,s.team),'skill');const raw=JSON.stringify({schema:4,...s});const loaded=decodeSave(raw);assert.deepEqual(loaded,s);const m=new Map([[SAVE_KEY,raw]]);assert.ok(writeSave({getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,v)},loaded));assert.equal(m.get(SAVE_KEY+'.v0.0.11-backup'),raw);assert.equal(JSON.parse(m.get(SAVE_KEY)).schema,19);}});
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
 const ids=Object.keys(RECIPES);assert.deepEqual(GEAR_CATEGORIES.map(c=>gearByCategory(ids,c).length),[4,3,3,3]);assert.equal(new Set(GEAR_CATEGORIES.flatMap(c=>gearByCategory(ids,c))).size,ids.length);assert.deepEqual(gearByCategory(ids,'all'),ids);assert.deepEqual(gearByCategory(['claws','mail'],'armor'),['mail']);assert.deepEqual(gearByCategory(['claws'],'crystal'),[]);
});
test('forge both tabs use category filter and existing craft/equip handlers',()=>{
 const source=readFileSync(new URL('../src/components/Forge.tsx',import.meta.url),'utf8');assert.ok(source.includes('aria-pressed={category===key}'));assert.ok(source.includes('ids={allRecipes}'));assert.ok(source.includes('ids={bag.crafted}'));assert.equal((source.match(/visible\.map/g)||[]).length,2);assert.ok(source.includes('onCraft(key)'));assert.ok(source.includes('onEquip(id,key)'));
});
test('forest resource nodes are unique, accessible and separate from encounters and exits',()=>{
 assert.equal(new Set(ALL_RESOURCES.map(r=>r.id)).size,16);assert.equal(resourcesFor('forest').length,10);assert.equal(resourcesFor('clearing').length,6);assert.equal(resourcesFor('city').length,0);assert.equal(resourcesFor('tower6').length,0);for(const r of FOREST_RESOURCES){assert.ok(freePoint(r,'forest'));assert.equal(gateFor(r,'forest'),null);assert.ok(encountersFor('forest').every(e=>Math.hypot(e.x-r.x,e.z-r.z)>2.8));assert.equal(nearestResource(r,[],'forest')?.id,r.id);}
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
test('guard reduces damage and restores energy; skill spends energy',()=>{let b=createBattle('ember');const attack=act(b,'attack');const guard=act(b,'guard');assert.ok(guard.allyHp>attack.allyHp);assert.equal(guard.energy,4);b=act(b,'skill');assert.equal(b.energy,2);assert.equal(b.cooldown,2);assert.equal(act(b,'skill'),b);b=act(b,'guard');assert.equal(b.energy,3);assert.equal(b.cooldown,1);b=act(b,'attack');assert.equal(b.cooldown,0);assert.equal(b.energy,4);assert.equal(act(b,'skill').energy,2);});
test('a lethal hit prevents retaliation and victory cannot be repeated',()=>{let b=createBattle('moss');b={...b,enemyHp:1};const v=act(b,'attack');assert.equal(v.status,'victory');assert.equal(v.allyHp,b.allyHp);assert.equal(act(v,'attack'),v);const p=claimVictory(initialProgress,v);assert.deepEqual(p,{xp:40,cards:['aqua','moss'],defeated:['moss'],beastXp:{aqua:40,moss:0}});assert.equal(claimVictory(p,v),p);});
test('both encounters can be won sequentially with current balance',()=>{let p=initialProgress,h={};for(const id of ['moss','ember']){let b=createBattle(id,p.xp,id==='moss'?['aqua']:['aqua','moss'],h);for(let i=0;i<30&&b.status==='active';i++)b=act(b,id==='ember'&&b.energy>=2&&!b.cooldown?'skill':'attack');assert.equal(b.status,'victory',id);h=saveHealth(h,b);p=claimVictory(p,b);}assert.equal(p.xp,100);assert.equal(p.cards.length,3);assert.equal(createBattle('ember',p.xp).ally.level,3);});
test('defeat is reachable and grants no rewards',()=>{let b=createBattle('ember');for(let i=0;i<100&&b.status==='active';i++)b=act(b,'guard');assert.equal(b.status,'defeat');assert.equal(b.allyHp,0);assert.equal(claimVictory(initialProgress,b),initialProgress);assert.equal(act(b,'attack'),b);});
test('enemy uses elemental attack every third round',()=>{let b=createBattle('moss');for(let i=0;i<3;i++)b=act(b,'guard');assert.ok(b.log.slice(-6).some(line=>line.includes('стихийный удар')));assert.equal(damage(b.enemy,b.ally,1.35,true,true)>0,true);});

const {toggleTeam,leadTeam,MOVES} = _module6;
test('team accepts owned cards only, cannot be empty or duplicate members',()=>{let t=['aqua'];assert.equal(toggleTeam(t,'aqua',['aqua']),t);assert.equal(toggleTeam(t,'moss',['aqua']),t);t=toggleTeam(t,'moss',['aqua','moss','ember']);t=toggleTeam(t,'ember',['aqua','moss','ember']);assert.deepEqual(t,['aqua','moss','ember']);assert.deepEqual(toggleTeam(t,'moss',t),['aqua','ember']);assert.deepEqual(leadTeam(t,'ember'),['ember','aqua','moss']);assert.equal(leadTeam(['aqua'],'ember')[0],'aqua');});
test('selected leader has its own stats, element and named skill',()=>{for(const id of ['aqua','moss','ember']){const b=createBattle('ember',40,id);assert.equal(b.ally.id,id);assert.equal(b.ally.level,2);assert.match(act(b,'skill').log[1],new RegExp(MOVES[id].skill.name));}});
test('repeated training victory never grants duplicate card or xp',()=>{const win={...createBattle('moss'),status:'victory'};const p=claimVictory(initialProgress,win);assert.equal(claimVictory(p,win),p);});

const {switchBeast,saveHealth,currentHp,restoreHealth,canFight,scaledBeast,enemyIntent} = _module6;
test('voluntary switch uses a round and the incoming beast takes damage; energy is individual',()=>{let b=createBattle('ember',0,['aqua','moss']);b=act(b,'skill');const hp=b.allyHp;const swapped=switchBeast(b,'moss');assert.equal(swapped.turn,b.turn+1);assert.equal(swapped.activeId,'moss');assert.ok(swapped.allyHp<55);assert.equal(swapped.energy,4);assert.equal(swapped.team[0].energy,2);assert.equal(swapped.team[0].hp,hp);assert.equal(swapped.team[0].cooldown,1);const back=switchBeast(swapped,'aqua');assert.equal(back.energy,2);assert.equal(back.cooldown,0);});
test('knockout permits free forced switch and blocks ordinary actions',()=>{let b=createBattle('ember',0,['aqua','moss'],{aqua:1});b=act(b,'attack');assert.equal(b.status,'active');assert.equal(b.allyHp,0);assert.equal(act(b,'guard'),b);const n=switchBeast(b,'moss');assert.equal(n.turn,b.turn);assert.equal(n.allyHp,55);assert.equal(switchBeast(n,'aqua'),n);});
test('battle defeat occurs only after entire roster falls',()=>{let b=createBattle('ember',0,['aqua','moss'],{aqua:1,moss:1});b=act(b,'attack');b=switchBeast(b,'moss');b=act(b,'attack');assert.equal(b.status,'defeat');assert.equal(b.team.every(f=>f.hp===0),true);assert.equal(switchBeast(b,'aqua'),b);});
test('victory does not restore hp including after leveling up',()=>{let b=createBattle('moss',0,['aqua'],{aqua:45});b=act({...b,enemyHp:1},'attack');const h=saveHealth({},b);const p=claimVictory(initialProgress,b);assert.equal(currentHp('aqua',p.xp,h),45);const next=createBattle('ember',p.xp,['aqua','moss'],h);assert.equal(next.allyHp,45);assert.equal(next.team[1].hp,scaledBeast('moss',p.xp).hp);});
test('inn rest restores owned beasts explicitly and does not change others',()=>{const h={aqua:0,moss:3,ember:7};assert.equal(canFight(['aqua'],0,h),false);assert.throws(()=>createBattle('moss',0,['aqua'],h));const r=restoreHealth(['aqua','moss'],40,h);assert.equal(r.aqua,92);assert.equal(r.moss,63);assert.equal(r.ember,7);assert.equal(h.aqua,0);});
test('battle starts with first living reserve when leader is knocked out',()=>{const b=createBattle('moss',0,['aqua','moss'],{aqua:0});assert.equal(b.activeId,'moss');assert.equal(b.allyHp,55);assert.equal(switchBeast(b,'ember'),b);assert.equal(switchBeast(b,'moss'),b);});
test('enemy intent matches the actual round action',()=>{let b=createBattle('moss');assert.equal(enemyIntent(b.turn),'attack');b=act(b,'guard');b=act(b,'guard');assert.equal(enemyIntent(b.turn),'skill');b=act(b,'guard');assert.ok(b.log.slice(-6).some(line=>line.includes('стихийный удар')));});
test('switch that knocks out incoming reserve preserves living previous fighter',()=>{const b=createBattle('ember',0,['aqua','moss'],{moss:1});const n=switchBeast(b,'moss');assert.equal(n.allyHp,0);assert.equal(n.status,'active');const back=switchBeast(n,'aqua');assert.equal(back.turn,n.turn);assert.equal(back.allyHp,b.allyHp);});
}

// ===== gear-visual =====
{
const {test} = _module0;
const assert = _module1.default;
const {readFileSync} = _module8;
const {BEASTS} = _module6;
const {gearVisualAnchors} = _module17;
const {freshSnapshot,encodeSave,decodeSave,writeSave,SAVE_KEY} = _module2;
const src=name=>readFileSync(new URL('../src/'+name,import.meta.url),'utf8');
const art=src('components/BeastArt.tsx');
test('all 27 beasts have independent side weapon mounts within the SVG viewBox',()=>{
 for(const id of Object.keys(BEASTS)){
  const {head,body,front,back,accessory,weapon}=gearVisualAnchors(id);
  assert.equal(weapon[0]-body[0],55,id);
  assert.equal(weapon[1],body[1],id);
  // Includes the blade guard and hammer head plus stroke; only the mounting strap may overlap armor.
  assert.ok(weapon[0]-15>=body[0]+40,id);
  assert.ok(weapon[0]+44<=300&&weapon[1]-53>=0&&weapon[1]+46<=240,id);
  for(const p of [head,body,front,back,accessory])assert.ok(p[0]>0&&p[0]<300&&p[1]>0&&p[1]<240,id);
 }
});
test('all armor is drawn before weapon; blade and hammer use their own mount',()=>{
 const slots=[...art.matchAll(/data-gear-slot="(\w+)"/g)].map(m=>m[1]);
 assert.deepEqual(slots,['armor','crystal','accessory','weapon']);
 for(const id of ['runeblade','hammer'])assert.ok(art.includes(`gear.weapon==='${id}'&&<g transform={place(weapon)}>`),id);
 assert.ok(art.includes("gear.armor==='runeguard'&&<g transform={place(body)}>"));
 assert.ok(art.indexOf("gear.armor==='runeguard'")<art.indexOf("gear.weapon==='runeblade'&&<g"));
});
test('world texture, collection, forge and battle share the same gear renderer',()=>{
 for(const name of ['components/spriteTexture.tsx','components/BeastCard.tsx','components/Forge.tsx','App.tsx'])assert.match(src(name),/<BeastArt\b[^>]*\bgear=/,name);
 assert.match(src('components/Collection.tsx'),/<BeastCard\b[^>]*\bgear=/);
 assert.match(src('components/World.tsx'),/beastTexture\(currentPet\.companion,currentPet\.gear\)/);
});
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
function win(s,id){let b=createBattle(id,s.progress,s.team,s.health,s.bag.equipment);b.tactics=freshTactics(b);b.tactics.enemyEnergy=0;b=act({...b,enemyHp:1},'attack');if(id==='basalt')b=act(b,'attack');assert.equal(b.status,'victory');s.progress=claimVictory(s.progress,b);s.bag=rewardTrophy(s.bag,id);s.cleared.push(id);}
function completed(){const s=freshSnapshot();for(const r of RESOURCES)s.bag=gather(s.bag,r.id,r);for(const r of FOREST_RESOURCES)s.bag=gather(s.bag,r.id,r,'forest');for(const id of ['moss','ember','spark','stone','gale','fern','moon',...TOWER_ZONES.flatMap(z=>encountersFor(z).map(e=>e.id))])win(s,id);for(const id of ['claws','armor','crystal','charm'])s.bag=craft(s.bag,id,FORGE,'city');assert.equal(s.bag.crafted.length,4);return s;}
function turnIn(s,id,guild='city'){s.bag=acceptQuest(s.bag,id,true,guild);assert.equal(questStatus(id,s.bag,s.progress),'ready',id);s.bag=claimQuest(s.bag,s.progress,id,true,guild);assert.equal(questStatus(id,s.bag,s.progress),'claimed');}
test('new and shared boards are distinct; original five remain available at both',()=>{assert.equal(QUEST_IDS.length,11);for(const id of LEGACY_QUEST_IDS)for(const guild of ['city','city2'])assert.ok(guildAllows(id,guild));assert.ok(guildAllows('elements','city'));assert.ok(!guildAllows('elements','city2'));assert.ok(!guildAllows('forestSupplies','city'));assert.ok(guildAllows('forestSupplies','city2'));});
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
 s.battle=act({...s.battle,enemyHp:1},'attack');assert.equal(s.battle.status,'victory');s=decodeSave(encodeSave(s));assert.equal(captureResult(s.progress,s.battle),'missed');assert.equal(claimVictory(s.progress,s.battle).cards.length,1);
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
 const src=readFileSync(new URL('../src/components/World.tsx',import.meta.url),'utf8');assert.match(src,/onInteract\(liveCreatures\(\)\)/);assert.match(src,/onMove\(next,live\)/);assert.match(src,/c\.group\.visible=active/);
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
test('world binds only E and renders names for NPC, encounters and companion',()=>{const world=readFileSync(new URL('../src/components/World.tsx',import.meta.url),'utf8'),app=readFileSync(new URL('../src/App.tsx',import.meta.url),'utf8');assert.doesNotMatch(world,/Key[FGT]/);assert.match(world,/if\(!ev.repeat\)interactionRef.current/);assert.match(world,/nameplate\(n.name,n.role/);assert.match(world,/nameplate\(e.name/);assert.match(world,/petGroup\.add\(pet,petLabel\)/);assert.match(app,/interactionKey\(current\)!==interactionKey\(target\)/);assert.doesNotMatch(app,/<kbd>[FGT]<\/kbd>/);});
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
test('schema 14 migrates into separate slot, pending battle has stable fallback, old data exact',()=>{const s=freshSnapshot('clearing');s.battle={...createBattle('moss',s.progress),captureRoll:.12};const old=JSON.stringify({schema:14,...s}),m=new Map([[PRE_LOOT_SAVE_KEY,old]]),port={getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,v)};assert.deepEqual(loadSave(port).snapshot,s);assert.ok(writeSave(port,s));assert.equal(m.get(PRE_LOOT_SAVE_KEY),old);assert.equal(JSON.parse(m.get(SAVE_KEY)).schema,19);assert.deepEqual(loadSave(port).snapshot,s);const bad={...s,battle:{...s.battle,lootRoll:1}};assert.throws(()=>decodeSave(encodeSave(bad)));assert.throws(()=>decodeSave(JSON.stringify({schema:14,...s,battle:{...s.battle,lootRoll:.2}})));});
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
function funded(){const s=freshSnapshot();for(const id of ['moss','ember','spark','stone','gale','fern','moon']){s.progress=claimVictory(s.progress,act({...createBattle(id,s.progress),enemyHp:1},'attack'));s.bag=rewardTrophy(s.bag,id);}return s;}
function buyRecipe(s,id){for(const [k,n] of Object.entries(RECIPES[id].cost))s.bag=trade(s.bag,s.progress,k,'buy',true,n);}
test('bulk purchases and sales use exact totals for materials and potions',()=>{const s=funded(),start=goldBalance(s.bag,s.progress);for(const id of ['silver','rune','potion']){s.bag=trade(s.bag,s.progress,id,'buy',true,5);assert.equal(tradeCount(s.bag,id),5);s.bag=trade(s.bag,s.progress,id,'sell',true,5);assert.equal(tradeCount(s.bag,id),0);}assert.equal(goldBalance(s.bag,s.progress),start-5*(9+14+6));assert.equal(potionCount(s.bag),0);assert.deepEqual(decodeSave(encodeSave(s)),s);});
test('bulk trade is atomic, cannot exceed balance or inventory and rejects invalid quantities',()=>{const s=freshSnapshot(),b=s.bag;for(const n of [0,-1,1.5,NaN,Infinity,11])assert.equal(trade(b,s.progress,'wood','buy',true,n),b);assert.equal(trade(b,s.progress,'silver','buy',true,5),b);assert.equal(trade(b,s.progress,'wood','buy',false,5),b);assert.equal(trade(b,s.progress,'mossEssence','buy',true,1),b);s.bag=trade(b,s.progress,'wood','buy',true,5);assert.equal(goldBalance(s.bag,s.progress),0);assert.equal(trade(s.bag,s.progress,'wood','sell',true,10),s.bag);});
test('each new recipe consumes its own materials exactly, remains unique and forge-only',()=>{for(const id of ids){const s=funded();assert.equal(craft(s.bag,id,FORGE),s.bag);buyRecipe(s,id);const old=s.bag;assert.equal(craft(old,id,FORGE,'clearing'),old);s.bag=craft(old,id,FORGE);assert.notEqual(s.bag,old);for(const [k,n] of Object.entries(RECIPES[id].cost))assert.equal(s.bag.items[k]??0,old.items[k]-n);assert.equal(craft(s.bag,id,FORGE),s.bag);assert.deepEqual(decodeSave(encodeSave(s)),s);}});
test('runeblade skill is independent and survives a mid-battle reload',()=>{const s=funded();buyRecipe(s,'runeblade');s.bag=craft(s.bag,'runeblade',FORGE);s.bag=equip(s.bag,'aqua','runeblade',s.progress.cards);const rule=weaponSkill(s.bag.equipment.aqua);assert.equal(rule.name,'Рунный разрез');assert.match(actionDetails('aqua','weapon',s.bag.equipment.aqua),/Базовый урон: 54 ед\./);s.zone='clearing';s.position={...freshSnapshot('clearing').position};s.battle=act(createBattle('stone',s.progress,s.team,{},s.bag.equipment),'weapon');assert.equal(extraCooldown(s.battle.team[0],'weapon'),rule.cd);assert.deepEqual(decodeSave(encodeSave(s)),s);});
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
test('healing, shields, regeneration and passive thresholds use current max HP',()=>{const moon=scaledBeast('moon',400),stone=scaledBeast('stone',400),aqua=scaledBeast('aqua',400);assert.ok(actionDetails('moon','heavy',undefined,0,false,{actor:moon}).includes(`Лечение: до ${Math.round(moon.hp*.1)} HP`));assert.ok(actionDetails('stone','ward',undefined,0,false,{actor:stone}).includes(`Щит: ${Math.round(stone.hp*.28)} ед.`));assert.ok(passiveDetails('stone',stone).includes(`щит на ${Math.round(stone.hp*.2)} ед.`));assert.ok(passiveDetails('aqua',aqua).includes(`до ${Math.round(aqua.hp*.08)} HP`));assert.ok(actionDetails('aqua','heavy',undefined,0,false,{actor:aqua}).includes(`до ${Math.round(aqua.hp*.06)} HP`));});
test('periodic damage and enemy skill reduction use the relevant target and actor',()=>{const a=BEASTS.ember,t=BEASTS.moss;const d=actionDetails('ember','skill',undefined,1,true,{actor:a,target:t});assert.ok(d.includes(`≈${damage(a,t,1.35*1.35/1.65,true)} ед.`));assert.ok(d.includes(`Горение: ${Math.max(1,Math.round(t.hp*.045))} урона HP`));assert.ok(d.includes('Осталось: 1'));const spark=BEASTS.spark;assert.ok(actionDetails('spark','heavy',undefined,0,false,{actor:spark,target:t,charge:2}).includes(`≈${damage(spark,t,1.9*1.3,true)} ед.`));});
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
test('ordinary damage no longer has hidden passive multipliers; passive costs no energy',()=>{for(const a of Object.values(BEASTS))for(const b of Object.values(BEASTS))assert.equal(combatDamage(a,b,1.65,true),damage(a,b,1.65,true));const f=createBattle('ember',0,'moss');const n=act(f,'guard');assert.equal(n.energy,4);assert.equal(n.tactics.allies.moss.regen,2);});
test('weapon ability needs equipped weapon, spends energy, has independent cooldown',()=>{const naked=createBattle('stone');assert.equal(act(naked,'weapon'),naked);let b=createBattle('stone',0,'aqua',{}, {aqua:{weapon:'claws'}});assert.ok(hasWeaponSkill(b.ally));const hit=act(b,'weapon');assert.equal(hit.enemyHp,b.enemyHp-combatDamage(b.ally,b.enemy,1.8));assert.equal(hit.energy,2);assert.equal(extraCooldown(hit.team[0],'weapon'),2);assert.equal(act(hit,'weapon'),hit);assert.equal(hit.cooldown,0);b=act(hit,'guard');assert.equal(extraCooldown(b.team[0],'weapon'),1);b=act(b,'guard');assert.equal(extraCooldown(b.team[0],'weapon'),0);});
test('weapon skill follows item between beasts and is unavailable after unequip',()=>{const s=freshSnapshot('clearing');for(const r of RESOURCES)s.bag=gather(s.bag,r.id,r);s.bag=craft(s.bag,'claws',FORGE);s.bag=equip(s.bag,'aqua','claws',['aqua','moss']);let b=createBattle('stone',0,['aqua','moss'],{},s.bag.equipment);b=act(b,'weapon');b=switchBeast(b,'moss');assert.equal(act(b,'weapon'),b);assert.equal(extraCooldown(b.team[0],'weapon'),1);s.bag=unequip(s.bag,'aqua','weapon');s.bag=equip(s.bag,'moss','claws',['aqua','moss']);b=createBattle('stone',0,['aqua','moss'],{},s.bag.equipment);assert.equal(act(b,'weapon'),b);b=switchBeast(b,'moss');assert.ok(hasWeaponSkill(b.ally));assert.notEqual(act(b,'weapon'),b);});
test('individual XP divided only among deployed beasts; new capture starts at native level',()=>{const p={xp:100,cards:['aqua','moss','ember'],defeated:['moss','ember'],beastXp:{aqua:40,moss:0,ember:40}};let b=createBattle('wisp',p,p.cards);b.tactics=freshTactics(b);b.tactics.enemyEnergy=0;b=switchBeast(b,'moss');b=act({...b,enemyHp:1},'attack');const next=claimVictory(p,b);assert.equal(next.xp,170);assert.deepEqual(next.beastXp,{aqua:75,moss:35,ember:40,wisp:80});assert.equal(scaledBeast('wisp',next).level,3);assert.equal(claimVictory(next,b),next);const h=saveHealth({},b);assert.equal(currentHp('moss',next,h),b.allyHp);});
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
function win(s,id){s.progress=claimVictory(s.progress,act({...createBattle(id,s.progress),enemyHp:1},'attack'));s.bag=rewardTrophy(s.bag,id);s.cleared.push(id);}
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
test('all 16 nodes have individual countdowns, exact boundary and unchanged quest history',()=>{
 let b=emptyBag();for(const r of ALL_RESOURCES){const zone=r.id.startsWith('forest-')?'forest':'clearing';const before=b.items[r.kind]??0;b=gatherRenewable(b,r.id,r,zone,now);const seconds=RESOURCE_RESPAWN_SECONDS[r.kind];assert.equal(resourceRemaining(b,r,now),seconds);assert.equal(b.items[r.kind],before+r.amount);assert.equal(gatherRenewable(b,r.id,r,zone,now+seconds*1000-1),b);assert.equal(nearestResource(r,depletedResources(b,now),zone),null);b=gatherRenewable(b,r.id,r,zone,now+seconds*1000);assert.equal(b.items[r.kind],before+2*r.amount);assert.equal(b.resourceHarvests[r.id].count,2);}
 assert.equal(b.gathered.length,16);assert.equal(gatheredInZone('clearing',b.gathered),6);assert.equal(questProgress('forestSupplies',b,freshSnapshot().progress),6);
});
test('renewable gathering rejects invalid zone, distance and time',()=>{const b=emptyBag(),r=RESOURCES[0];for(const [p,z,t] of [[r,'city',now],[r,'forest',now],[{x:r.x+3,z:r.z},'clearing',now],[r,'clearing',NaN],[r,'clearing',-1]])assert.equal(gatherRenewable(b,r.id,p,z,t),b);});
test('save roundtrip reconciles repeated resource totals and retains countdowns',()=>{const s=freshSnapshot('clearing'),r=RESOURCES[0];s.bag=gatherRenewable(s.bag,r.id,r,'clearing',now);const ready=now+RESOURCE_RESPAWN_SECONDS[r.kind]*1000;s.bag=gatherRenewable(s.bag,r.id,r,'clearing',ready);const restored=decodeSave(encodeSave(s));assert.deepEqual(restored,s);assert.equal(resourceRemaining(restored.bag,r,ready+1000),89);assert.equal(resourceRemaining(restored.bag,r,ready+90000),0);assert.throws(()=>decodeSave(encodeSave({...s,bag:{...s.bag,items:{wood:7}}})));assert.throws(()=>decodeSave(encodeSave({...s,bag:{...s.bag,resourceHarvests:{[r.id]:{count:2,readyAt:-1}}}})));});
test('schema 15 legacy gathered nodes return immediately and previous slot remains exact',()=>{const s=freshSnapshot('clearing'),r=RESOURCES[0];s.bag=gather(s.bag,r.id,r);const raw=JSON.stringify({schema:15,...s}),m=new Map([[PRE_RESOURCE_SAVE_KEY,raw]]),port={getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,v)};const loaded=loadSave(port);assert.equal(loaded.status,'loaded');assert.deepEqual(loaded.snapshot,s);assert.equal(resourceRemaining(loaded.snapshot.bag,r,now),0);loaded.snapshot.bag=gatherRenewable(loaded.snapshot.bag,r.id,r,'clearing',now);assert.equal(loaded.snapshot.bag.items.wood,6);assert.equal(loaded.snapshot.bag.resourceHarvests[r.id].count,2);assert.ok(writeSave(port,loaded.snapshot));assert.equal(m.get(PRE_RESOURCE_SAVE_KEY),raw);assert.equal(JSON.parse(m.get(SAVE_KEY)).schema,19);assert.deepEqual(loadSave(port).snapshot,loaded.snapshot);});
test('repeat gathering never increments unique quest history or grants quest credit from purchases',()=>{const s=freshSnapshot(),r=FOREST_RESOURCES[0];for(let i=0;i<5;i++)s.bag=gatherRenewable(s.bag,r.id,r,'forest',now+i*90000);assert.equal(questProgress('forestSupplies',s.bag,s.progress),1);assert.equal(questProgress('supplies',s.bag,s.progress),0);assert.equal(s.bag.items.wood,20);});
test('camp UI removed; defeat goes to safe city, full rest only at inn',()=>{const app=readFileSync(new URL('../src/App.tsx',import.meta.url),'utf8'),world=readFileSync(new URL('../src/components/World.tsx',import.meta.url),'utf8'),css=readFileSync(new URL('../src/styles/main.scss',import.meta.url),'utf8'),quests=readFileSync(new URL('../src/game/quests.ts',import.meta.url),'utf8');for(const code of [app,world,css,quests])assert.doesNotMatch(code,/лагер|\bcamp\b|atCamp/i);assert.match(app,/else\{setZone\('city'\);position.current=\{\.\.\.CITY_START\}/);assert.match(app,/cityNpc.id==='inn'&&<><button className="primary" disabled=\{!needsRest\}/);assert.equal((app.match(/restoreHealth\(/g)||[]).length,1);assert.ok(freePoint(CITY_START,'city'));assert.match(app,/gathered=\{depleted\}/);});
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
test('defeat is restored without granting rewards or restoring HP',()=>{const s=freshSnapshot('clearing');let b=createBattle('ember',0,'aqua',{aqua:1});s.health={aqua:1};b=act(b,'guard');assert.equal(b.status,'defeat');s.battle=b;assert.deepEqual(roundtrip(s),s);});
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
function win(s,id){let b=createBattle(id,s.progress,s.team,s.health,s.bag.equipment);b.tactics=freshTactics(b);b.tactics.enemyEnergy=0;b=act({...b,enemyHp:1},'attack');if(id==='basalt')b=act(b,'attack');assert.equal(b.status,'victory');s.progress=claimVictory(s.progress,b);s.bag=rewardTrophy(s.bag,id);s.cleared.push(id);}
function completed(){const s=freshSnapshot();for(const r of RESOURCES)s.bag=gather(s.bag,r.id,r);for(const id of ['moss','ember','fern','moon',...TOWER_ZONES.flatMap(z=>encountersFor(z).map(e=>e.id))])win(s,id);s.bag=craft(s.bag,'claws',FORGE,'city');return s;}
const advance=(s,step,npc=STORY_STEPS[step].npc)=>{s.bag=advanceStory(s.bag,s.progress,npc,step,true,false);};
test('first mentor conversation accepts existing contract without duplicating it',()=>{const s=freshSnapshot();assert.equal(storyStep(s.bag),0);advance(s,0);assert.equal(storyStep(s.bag),1);assert.deepEqual(s.bag.quests.accepted,['initiation']);assert.equal(storyGold(s.bag),0);assert.equal(storyReady(1,s.bag,s.progress),false);const b=s.bag;advance(s,0);assert.equal(s.bag,b);});
test('story cannot skip steps or advance at wrong NPC, away from NPC or in combat',()=>{const s=completed();const b=s.bag;for(const args of [['mentor',2,true,false],['smith',0,true,false],['mentor',0,false,false],['mentor',0,true,true]])assert.equal(advanceStory(b,s.progress,...args),b);});
test('new campaign requires victories, crafting, forest and tower before corresponding dialogues',()=>{const s=freshSnapshot();advance(s,0);for(const r of RESOURCES)s.bag=gather(s.bag,r.id,r);s.bag=craft(s.bag,'claws',FORGE,'city');assert.equal(storyReady(1,s.bag,s.progress),false);win(s,'moss');win(s,'ember');advance(s,1);assert.equal(storyStep(s.bag),2);assert.equal(storyReady(2,s.bag,s.progress),false);win(s,'wisp');win(s,'sentinel');advance(s,2);assert.equal(storyReady(3,s.bag,s.progress),false);win(s,'fern');win(s,'moon');advance(s,3);assert.equal(storyStep(s.bag),4);assert.equal(storyReady(4,s.bag,s.progress),false);});
test('existing achievements count; all six dialogues save and finale pays once',()=>{const s=completed();const gold=goldBalance(s.bag,s.progress),port=memory(),old=JSON.stringify({schema:13,...s});port.setItem(SAVE_KEY,old);for(let i=0;i<STORY_STEPS.length;i++){assert.ok(storyReady(i,s.bag,s.progress));advance(s,i);assert.equal(storyStep(s.bag),i+1);assert.ok(writeSave(port,s));assert.deepEqual(decodeSave(port.getItem(SAVE_KEY)),s);}assert.equal(goldBalance(s.bag,s.progress),gold+100);assert.equal(storyGold(s.bag),100);const b=s.bag;advance(s,5);assert.equal(s.bag,b);assert.equal(port.getItem(SAVE_KEY+'.v0.0.30-backup'),old);s.bag=trade(s.bag,s.progress,'wood','buy',true);assert.ok(writeSave(port,s));assert.equal(port.getItem(SAVE_KEY+'.v0.0.30-backup'),old);});
test('invalid story counters or claims without prerequisites are rejected before save',()=>{const s=freshSnapshot(),port=memory();assert.ok(writeSave(port,s));const raw=port.getItem(SAVE_KEY);for(const x of [-1,1.5,7,'6',null,2,6]){assert.equal(validStoryStep(x,s.bag,s.progress),false);s.bag.storyStep=x;assert.throws(()=>decodeSave(encodeSave(s)));assert.equal(writeSave(port,s),false);assert.equal(port.getItem(SAVE_KEY),raw);}});
test('story panel is present in journal, mentor and forge; advance checks actual city NPC and battle',()=>{const app=readFileSync(new URL('../src/App.tsx',import.meta.url),'utf8'),forge=readFileSync(new URL('../src/components/Forge.tsx',import.meta.url),'utf8'),panel=readFileSync(new URL('../src/components/StoryPanel.tsx',import.meta.url),'utf8');assert.match(app,/!battle&&zone==='city'&&nearestCityNpc\(position.current,zone\)\?\.id===npc/);assert.match(app,/<StoryPanel bag=\{bag\} progress=\{progress\}\/>/);assert.match(app,/npc="mentor"/);assert.match(forge,/npc="smith"/);assert.match(panel,/onAdvance\(step\)/);});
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
test('mentor starts shared first contract and story follows permanent victories',()=>{const s=freshSnapshot();assert.equal(mentorChapter(s.bag,s.progress).canBegin,true);s.bag=acceptQuest(s.bag,'initiation',true);assert.equal(mentorChapter(s.bag,s.progress).canBegin,false);assert.equal(questStatus('initiation',s.bag,s.progress),'active');for(const id of ['moss','ember']){s.progress=claimVictory(s.progress,act({...createBattle(id,s.progress),enemyHp:1},'attack'));s.bag=rewardTrophy(s.bag,id);s.cleared.push(id);}assert.equal(questStatus('initiation',s.bag,s.progress),'ready');assert.match(mentorChapter(s.bag,s.progress).text,/Эйру/);s.bag=claimQuest(s.bag,s.progress,'initiation',true);assert.equal(claimQuest(s.bag,s.progress,'initiation',true),s.bag);assert.deepEqual(decodeSave(encodeSave(s)),s);});
test('new story slot preserves previous data; invalid snapshot cannot overwrite valid record',()=>{const storage=memory(),old='old or invalid data kept for rollback';storage.setItem(PREVIOUS_SAVE_KEY,old);assert.equal(loadSave(storage).status,'new');const s=freshSnapshot();assert.ok(writeSave(storage,s));const raw=storage.getItem(SAVE_KEY);s.team=['unknown'];assert.equal(writeSave(storage,s),false);assert.equal(storage.getItem(SAVE_KEY),raw);assert.equal(storage.getItem(PREVIOUS_SAVE_KEY),old);assert.equal(loadSave(storage).status,'loaded');});
test('every innate and passive tooltip is sourced from the current move data; weapon details follow equipment',()=>{for(const id of Object.keys(BEASTS)){assert.match(passiveDetails(id),/Срабатывает автоматически/);for(const a of ['skill','heavy','ward']){const d=actionDetails(id,a,undefined,1);assert.match(d,/урон/);assert.match(d,/Расход: \d энергии/);assert.match(d,/Осталось: 1/);}}for(const [id,w] of Object.entries(WEAPON_SKILLS)){const d=actionDetails('aqua','weapon',{weapon:id},1);assert.match(d,/Базовый урон: \d+ ед\./);assert.ok(d.includes(`${w.cost} энергии`));}assert.match(actionDetails('aqua','weapon'),/кузнице/);assert.match(actionDetails('stone','guard'),/55%/);});
test('tooltip is portalled outside clipped battle and overlay panels; disabled actions remain inspectable',()=>{const app=readFileSync(new URL('../src/App.tsx',import.meta.url),'utf8'),tip=readFileSync(new URL('../src/components/SkillHint.tsx',import.meta.url),'utf8'),css=readFileSync(new URL('../src/styles/main.scss',import.meta.url),'utf8');assert.match(tip,/createPortal\(/);assert.match(tip,/document.body/);assert.match(tip,/role="tooltip"/);assert.match(tip,/onMouseEnter=/);assert.match(tip,/onMouseLeave=/);assert.match(tip,/focusable=\{disabled\}/);assert.match(css,/\.passive-hint\{[^}]*cursor:pointer/);assert.match(css,/\.skill-cell button:disabled\{pointer-events:none/);assert.match(readFileSync(new URL('../src/components/Collection.tsx',import.meta.url),'utf8'),/<BeastCard/);assert.match(readFileSync(new URL('../src/components/BeastCard.tsx',import.meta.url),'utf8'),/skills\.map/);assert.match(readFileSync(new URL('../src/game/cardPresentation.ts',import.meta.url),'utf8'),/MOVES\[id\]\[key\]/);assert.match(app,/const chapter=mentorChapter\(/);});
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
test('companion begins beside hero and catches up during sprint',()=>{let hero={...START},pet=companionTarget(hero,'clearing');assert.ok(Math.hypot(hero.x-pet.x,hero.z-pet.z)<2);for(let i=0;i<60;i++){hero=movePlayer(hero,0,-1,.05,8);pet=followCompanion(pet,hero,.05,'clearing');assert.ok(freePoint(pet,'clearing'));assert.ok(Math.hypot(hero.x-pet.x,hero.z-pet.z)<5);}for(let i=0;i<60;i++)pet=followCompanion(pet,hero,.05,'clearing');assert.ok(Math.hypot(hero.x-pet.x,hero.z-pet.z)<2);});
test('companion picks safe positions near obstacles, edges and after large separation',()=>{for(const zone of ['clearing','tower'])for(const hero of [{x:0,z:-13},{x:7,z:3},{x:-12.9,z:12.9}]){assert.ok(freePoint(companionTarget(hero,zone),zone));assert.deepEqual(followCompanion({x:100,z:100},hero,.016,zone),companionTarget(hero,zone));}});
test('companion does not get stuck behind a tower pillar',()=>{const hero={x:7,z:4},target=companionTarget(hero,'tower');let pet={x:7,z:8};for(let i=0;i<160;i++)pet=followCompanion(pet,hero,.05,'tower');assert.ok(freePoint(pet,'tower'));assert.ok(Math.hypot(pet.x-target.x,pet.z-target.z)<.2);});
test('tower access requires both first victories and one crafted item, not repeat clears',()=>{assert.equal(towerUnlocked(['moss'],['claws']),false);assert.equal(towerUnlocked(['moss','ember'],[]),false);assert.equal(towerUnlocked(['moss','ember'],['claws']),true);assert.ok(atGate(TOWER_GATE,'clearing'));assert.ok(!atGate(START,'clearing'));assert.ok(atGate(TOWER_EXIT,'tower'));assert.ok(freePoint(TOWER_START,'tower'));});
test('floor boundaries and pillars are independent of clearing collisions',()=>{assert.equal(movePlayer({x:TOWER_LIMIT,z:0},1,0,.05,5,'tower').x,TOWER_LIMIT);let p={x:7,z:8};for(let i=0;i<20;i++)p=movePlayer(p,0,-1,.05,5,'tower');assert.ok(p.z>=7.42);for(const e of TOWER_ENCOUNTERS){assert.ok(freePoint(e,'tower'));assert.equal(nearestEncounter(e,[],'tower')?.id,e.id);assert.equal(nearestEncounter(e,[e.id],'tower'),null);assert.notEqual(nearestEncounter(e,[],'clearing')?.id,e.id);}});
test('new tower creatures award independent cards and XP, not duplicate rewards',()=>{let p=initialProgress;for(const e of TOWER_ENCOUNTERS){const b=createBattle(e.id,100,['aqua']);assert.equal(b.enemy.name,e.name);const won=act({...b,enemyHp:1},'attack');p=claimVictory(p,won);assert.ok(p.cards.includes(e.id));assert.equal(claimVictory(p,won),p);assert.equal(createBattle('moss',p.xp,e.id).ally.id,e.id);}assert.equal(p.xp,160);assert.equal(p.cards.length,3);});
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
test('fast travel destinations roundtrip existing save without touching HP, inventory or victories',()=>{const s=freshSnapshot('clearing');for(const r of RESOURCES)s.bag=gather(s.bag,r.id,r);for(const id of clears(2)){let b=createBattle(id,s.progress,s.team,s.health,s.bag.equipment);b.tactics=freshTactics(b);b.tactics.enemyEnergy=0;b=act({...b,enemyHp:1},'attack');assert.equal(b.status,'victory');s.progress=claimVictory(s.progress,b);s.bag=rewardTrophy(s.bag,id);s.cleared.push(id);}s.bag=craft(s.bag,'claws',FORGE);s.health={aqua:10};s.zone='tower2';s.position={...START};const before=decodeSave(encodeSave(s));for(const target of [0,2,1]){const next=towerFastDestination(s.zone,s.position,target,s.progress.defeated,s.bag.crafted);assert.ok(next);Object.assign(s,next);assert.deepEqual(decodeSave(encodeSave(s)),s);}for(const key of ['progress','team','health','cleared','bag','battle'])assert.deepEqual(s[key],before[key]);});
test('UI opens menu outside battle, pauses movement, and changes only zone and position on travel',()=>{const src=readFileSync(new URL('../src/App.tsx',import.meta.url),'utf8');const panel=readFileSync(new URL('../src/components/TowerTravel.tsx',import.meta.url),'utf8');assert.match(src,/const paused=[^;]*towerTravel/);assert.match(src,/towerTravel&&!battle&&<TowerTravel/);assert.match(src,/towerFastDestination\(zone,position.current,target,progress.defeated,bag.crafted,!!battle\)/);assert.match(panel,/disabled=\{here\|\|!done\}/);assert.match(panel,/onTravel\(0\)/);});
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
function win(s,id){let b=createBattle(id,s.progress,s.team,s.health,s.bag.equipment);b.tactics=freshTactics(b);b.tactics.enemyEnergy=0;b=act({...b,enemyHp:1},'attack');if(id==='basalt')b=act(b,'attack');assert.equal(b.status,'victory');s.progress=claimVictory(s.progress,b);s.bag=rewardTrophy(s.bag,id);s.cleared.push(id);return b;}
function ready(){const s=freshSnapshot('clearing');for(const r of RESOURCES)s.bag=gather(s.bag,r.id,r);for(const id of ids(9))win(s,id);s.bag=craft(s.bag,'claws',FORGE);s.zone='tower9';s.position={...TOWER_RETURN};return s;}
test('last floor requires nine complete seals; one exclusive guardian, no eleventh floor',()=>{assert.equal(tenthFloorUnlocked(ids(8)),false);assert.equal(tenthFloorUnlocked(ids(9)),true);assert.equal(travelDestination(TOWER_ASCENT,'tower9',true,true,true,true,true,true,true,true,true,false),null);assert.deepEqual(travelDestination(TOWER_ASCENT,'tower9',true,true,true,true,true,true,true,true,true,true),{zone:'tower10',position:TOWER2_START});assert.equal(gateFor(TOWER_ASCENT,'tower10'),null);assert.deepEqual(travelDestination(TOWER_EXIT,'tower10',true,true,true,true,true,true,true,true,true,true),{zone:'tower9',position:TOWER_RETURN});const es=encountersFor('tower10');assert.equal(es.length,1);assert.equal(es[0].id,'aether');assert.ok(freePoint(es[0],'tower10'));assert.equal(nearestEncounter(es[0],[],'tower10').id,'aether');for(const z of ['clearing','forest','city','city2',...TOWER_ZONES.slice(0,9)])assert.ok(!encountersFor(z).some(e=>e.id==='aether'));});
test('guardian passive triggers once on surviving direct HP hit at half health; cleanses and shields',()=>{let b=createBattle('aether',0,'stone');b.tactics=freshTactics(b);b.tactics.enemyEnergy=0;b.enemyHp=281;Object.assign(b.tactics.enemy,{burn:2,bleed:2,weak:2,vulnerable:2});const n=act(b,'attack');assert.ok(n.tactics.enemy.used);assert.equal(n.tactics.enemy.shield,168);for(const k of ['burn','bleed','weak','vulnerable'])assert.equal(n.tactics.enemy[k],0);assert.ok(n.log.some(x=>x.includes('Пробуждение печати')));const q=act(n,'attack');assert.equal(q.log.filter(x=>x.includes('Пробуждение печати')).length,1);});
test('guardian passive also works on collected ally; lethal hit does not trigger it',()=>{let b=createBattle('stone',0,'aether',{aether:250});b.tactics=freshTactics(b);b.tactics.enemyEnergy=0;const n=act(b,'attack');assert.ok(n.tactics.allies.aether.used);assert.ok(n.tactics.allies.aether.shield>0);b=createBattle('aether',0,'stone');b.tactics=freshTactics(b);b.enemyHp=1;const q=act(b,'attack');assert.equal(q.status,'victory');assert.equal(q.tactics.enemy.used,false);});
test('final victory grants unique mythical card, XP and gold exactly once and unlocks finale',()=>{const s=ready(),old=s.progress,gold=goldBalance(s.bag,old);assert.equal(towerCompleted(old.defeated),false);assert.equal(clearedTowerFloors(old.defeated),9);assert.equal(towerFastDestination('tower9',START,10,old.defeated,s.bag.crafted),null);const b=win(s,'aether');assert.equal(s.progress.xp-old.xp,800);assert.equal(goldBalance(s.bag,s.progress)-gold,400);assert.equal(XP_REWARDS.aether,800);assert.equal(claimVictory(s.progress,b),s.progress);assert.equal(BEASTS.aether.rarity,'Мифический');assert.deepEqual(filterCollection(s.progress,[],{element:'all',rarity:'Мифический',teamOnly:false,query:'',sort:'collection'}),['aether']);assert.ok(towerCompleted(s.progress.defeated));assert.equal(clearedTowerFloors(s.progress.defeated),10);assert.match(mentorChapter(s.bag,s.progress).title,/Сердце башни/);const d=towerFastDestination('clearing',TOWER_GATE,10,s.progress.defeated,s.bag.crafted);assert.equal(d.zone,'tower10');assert.ok(freePoint(d.position,d.zone));assert.equal(gateFor(d.position,d.zone),null);});
test('V0.0.29 save backup and final floor active battle, victory and return roundtrip',()=>{const s=ready(),old=JSON.stringify({schema:13,...s}),m=new Map([[SAVE_KEY,old]]),port={getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,v)};s.zone='tower10';s.position={...TOWER2_START};s.battle=createBattle('aether',s.progress,s.team,s.health,s.bag.equipment);s.battle.tactics=freshTactics(s.battle);s.battle.tactics.enemy.used=true;s.battle.tactics.enemy.shield=168;assert.ok(writeSave(port,s));assert.equal(m.get(SAVE_KEY+'.v0.0.29-backup'),old);assert.deepEqual(decodeSave(m.get(SAVE_KEY)),s);s.battle=null;win(s,'aether');assert.ok(writeSave(port,s));assert.deepEqual(decodeSave(m.get(SAVE_KEY)),s);Object.assign(s,towerFastDestination('tower10',START,0,s.progress.defeated,s.bag.crafted));assert.ok(writeSave(port,s));assert.deepEqual(decodeSave(m.get(SAVE_KEY)),s);assert.equal(m.get(SAVE_KEY+'.v0.0.29-backup'),old);const invalid=freshSnapshot();invalid.zone='tower10';assert.throws(()=>decodeSave(encodeSave(invalid)));});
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
function prepared(){const s=freshSnapshot('clearing');for(const r of RESOURCES)s.bag=gather(s.bag,r.id,r);for(const id of ['moss','ember','wisp','sentinel']){const b=createBattle(id,s.progress,s.team);s.progress=claimVictory(s.progress,act({...b,enemyHp:1},'attack'));s.bag=rewardTrophy(s.bag,id);s.cleared.push(id);}for(const id of ['claws','armor','crystal','charm']){s.bag=craft(s.bag,id,FORGE);s.bag=equip(s.bag,'aqua',id,s.progress.cards);}s.team=['aqua','ember','sentinel'];s.zone='tower';s.position={...TOWER_ASCENT};return s;}
test('second floor requires permanent first floor victories',()=>{assert.equal(secondFloorUnlocked(['wisp']),false);assert.equal(travelDestination(TOWER_ASCENT,'tower',true,false),null);assert.ok(secondFloorUnlocked(['wisp','sentinel']));assert.deepEqual(travelDestination(TOWER_ASCENT,'tower',true,true),{zone:'tower2',position:TOWER2_START});});
test('second floor safe bidirectional passage, no immediate bounce',()=>{const up=travelDestination(TOWER_ASCENT,'tower',true,true);const down=travelDestination(TOWER_EXIT,'tower2',true,true);assert.deepEqual(down,{zone:'tower',position:TOWER_RETURN});for(const d of [up,down]){assert.ok(freePoint(d.position,d.zone));assert.equal(gateFor(d.position,d.zone),null);}assert.equal(gateFor(TOWER_ASCENT,'tower2'),'tower3');});
test('new floor has collision and two exclusive encounters',()=>{for(const o of TOWER2_OBSTACLES)assert.equal(freePoint(o,'tower2'),false);for(const e of TOWER2_ENCOUNTERS){assert.ok(freePoint(e,'tower2'));assert.equal(nearestEncounter(e,[],'tower2').id,e.id);assert.equal(nearestEncounter(e,[e.id],'tower2'),null);assert.notEqual(nearestEncounter(e,[],'tower')?.id,e.id);}});
test('companion follows on the second floor',()=>{let p=companionTarget(TOWER2_START,'tower2');const hero={x:0,z:-8};for(let i=0;i<120;i++)p=followCompanion(p,hero,.05,'tower2');assert.ok(freePoint(p,'tower2'));assert.ok(Math.hypot(p.x-hero.x,p.z-hero.z)<2);});
test('second floor rewards and skills are unique and cannot repeat',()=>{const s=prepared();for(const e of TOWER2_ENCOUNTERS){assert.ok(PASSIVES[e.id]);assert.notEqual(extraName(e.id,'heavy'),extraName(e.id,'ward'));const b=createBattle(e.id,s.progress,s.team);const win=act({...b,enemyHp:1},'attack');const next=claimVictory(s.progress,win);assert.equal(next.xp,s.progress.xp+XP_REWARDS[e.id]);assert.equal(next.beastXp[e.id],(e.level-1)*40);assert.equal(claimVictory(next,win),next);s.progress=next;}});
test('schema 5 migration preserves data and creates exact rollback backup',()=>{const s=prepared();const raw=JSON.stringify({schema:5,...s});const m=new Map([[SAVE_KEY,raw]]);const p=decodeSave(raw);assert.deepEqual(p,s);assert.equal(writeSave({getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,v)},p),true);assert.equal(m.get(SAVE_KEY+'.v0.0.12-backup'),raw);assert.equal(JSON.parse(m.get(SAVE_KEY)).schema,19);});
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
function win(s,id){const b=createBattle(id,s.progress,s.team,s.health,s.bag.equipment);b.tactics=freshTactics(b);b.tactics.enemyEnergy=0;let result=act({...b,enemyHp:1},'attack');if(id==='basalt'){assert.equal(result.enemyHp,1);assert.equal(result.tactics.enemy.used,true);result=act(result,'attack');}assert.equal(result.status,'victory');s.progress=claimVictory(s.progress,result);s.bag=rewardTrophy(s.bag,id);s.cleared.push(id);return result;}
function prepared(){const s=freshSnapshot('clearing');for(const r of RESOURCES)s.bag=gather(s.bag,r.id,r);for(const id of ['moss','ember','wisp','sentinel','obsidian','storm'])win(s,id);s.bag=craft(s.bag,'claws',FORGE);s.bag=equip(s.bag,'aqua','claws',s.progress.cards);s.team=['aqua','obsidian','storm'];s.zone='tower2';s.position={...TOWER_ASCENT};return s;}
test('third and fourth floors require all permanent previous victories',()=>{const s=prepared();assert.ok(thirdFloorUnlocked(s.progress.defeated));assert.equal(thirdFloorUnlocked(s.progress.defeated.filter(id=>id!=='storm')),false);assert.equal(fourthFloorUnlocked(s.progress.defeated),false);assert.equal(travelDestination(TOWER_ASCENT,'tower2',true,true,false),null);assert.equal(travelDestination(TOWER_ASCENT,'tower3',true,true,true,false),null);for(const e of TOWER3_ENCOUNTERS)win(s,e.id);assert.ok(fourthFloorUnlocked(s.progress.defeated));});
test('both new floors have safe bidirectional passage and fifth floor requires its unlock',()=>{for(const [a,b] of [['tower2','tower3'],['tower3','tower4']]){const up=travelDestination(TOWER_ASCENT,a,true,true,true,true),down=travelDestination(TOWER_EXIT,b,true,true,true,true);assert.deepEqual(up,{zone:b,position:TOWER2_START});assert.deepEqual(down,{zone:a,position:TOWER_RETURN});for(const d of [up,down]){assert.ok(freePoint(d.position,d.zone));assert.equal(gateFor(d.position,d.zone),null);}}assert.equal(gateFor(TOWER_ASCENT,'tower4'),'tower5');assert.equal(travelDestination(TOWER_ASCENT,'tower4',true,true,true,true),null);assert.equal(floorNumber('tower4'),4);assert.equal(floorName('tower3'),'Зал вечного инея');});
test('new floors have independent collision maps and reachable encounters',()=>{for(const [zone,es] of [['tower3',TOWER3_ENCOUNTERS],['tower4',TOWER4_ENCOUNTERS]]){for(const o of obstaclesFor(zone))assert.equal(freePoint(o,zone),false);for(const e of es){assert.ok(freePoint(e,zone));assert.equal(nearestEncounter(e,[],zone).id,e.id);assert.equal(nearestEncounter(e,[e.id],zone),null);}}});
test('companion follows on both floors',()=>{for(const zone of ['tower3','tower4']){let p=companionTarget(TOWER2_START,zone);const hero={x:0,z:-8};for(let i=0;i<120;i++)p=followCompanion(p,hero,.05,zone);assert.ok(freePoint(p,zone));assert.ok(Math.hypot(p.x-hero.x,p.z-hero.z)<2);}});
test('four new cards, native levels, distinct skills, and one-time XP and gold',()=>{const s=prepared();for(const e of [...TOWER3_ENCOUNTERS,...TOWER4_ENCOUNTERS]){const xp=s.progress.xp,gold=goldBalance(s.bag,s.progress),b=win(s,e.id);assert.equal(s.progress.xp,xp+XP_REWARDS[e.id]);assert.equal(goldBalance(s.bag,s.progress),gold+XP_REWARDS[e.id]/2);assert.equal(s.progress.beastXp[e.id],(e.level-1)*40);assert.ok(PASSIVES[e.id]);assert.notEqual(extraName(e.id,'heavy'),extraName(e.id,'ward'));assert.equal(claimVictory(s.progress,b),s.progress);assert.ok(s.progress.cards.includes(e.id));}});
test('active battles and position restore on both floors; invalid unlocks rejected',()=>{const s=prepared();for(const [zone,es] of [['tower3',TOWER3_ENCOUNTERS],['tower4',TOWER4_ENCOUNTERS]]){s.zone=zone;s.position={x:es[0].x,z:es[0].z};s.battle=act(createBattle(es[0].id,s.progress,s.team,s.health,s.bag.equipment),'skill');assert.deepEqual(decodeSave(encodeSave(s)),s);const invalid=freshSnapshot('clearing');invalid.zone=zone;assert.throws(()=>decodeSave(encodeSave(invalid)));assert.throws(()=>decodeSave(JSON.stringify({schema:11,...s})));s.position={x:99,z:99};assert.deepEqual(decodeSave(encodeSave(s)).position,TOWER2_START);s.battle=null;for(const e of es)win(s,e.id);}});
test('schema 11 migration preserves city and tower progress and exact backup',()=>{for(const zone of ['city2','tower2']){const s=prepared();s.zone=zone;s.position=zone==='city2'?{x:0,z:-14}:{...TOWER_ASCENT};const raw=JSON.stringify({schema:11,...s});const loaded=decodeSave(raw);assert.deepEqual(loaded,s);const m=new Map([[SAVE_KEY,raw]]);assert.ok(writeSave({getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,v)},loaded));assert.equal(m.get(SAVE_KEY+'.v0.0.19-backup'),raw);assert.equal(JSON.parse(m.get(SAVE_KEY)).schema,19);}});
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
function win(s,id){let b=createBattle(id,s.progress,s.team,s.health,s.bag.equipment);b.tactics=freshTactics(b);b.tactics.enemyEnergy=0;b=act({...b,enemyHp:1},'attack');if(id==='basalt')b=act(b,'attack');assert.equal(b.status,'victory');s.progress=claimVictory(s.progress,b);s.bag=rewardTrophy(s.bag,id);s.cleared.push(id);return b;}
function prepared(){const s=freshSnapshot('clearing');for(const r of RESOURCES)s.bag=gather(s.bag,r.id,r);for(const id of ['moss','ember','wisp','sentinel','obsidian','storm','frost','glacier','cinder','basalt'])win(s,id);s.bag=craft(s.bag,'claws',FORGE);s.team=['basalt','glacier','aqua'];s.zone='tower4';s.position={...TOWER_ASCENT};return s;}
const state=b=>b.tactics.allies[b.activeId];
const setup=(id,hp)=>{const b=createBattle('stone',0,id,hp===undefined?{}:{[id]:hp});b.tactics=freshTactics(b);b.tactics.enemyEnergy=0;return b;};
test('floors five and six are gated by permanent previous floor victories',()=>{const s=prepared();assert.ok(fifthFloorUnlocked(s.progress.defeated));assert.ok(!fifthFloorUnlocked(s.progress.defeated.filter(x=>x!=='basalt')));assert.ok(!sixthFloorUnlocked(s.progress.defeated));assert.equal(travelDestination(TOWER_ASCENT,'tower5',true,true,true,true,true,false),null);for(const e of TOWER5_ENCOUNTERS)win(s,e.id);assert.ok(sixthFloorUnlocked(s.progress.defeated));});
test('safe passage, collision and companion movement on both new floors',()=>{for(const [a,b,es] of [['tower4','tower5',TOWER5_ENCOUNTERS],['tower5','tower6',TOWER6_ENCOUNTERS]]){const up=travelDestination(TOWER_ASCENT,a,true,true,true,true,true,true),down=travelDestination(TOWER_EXIT,b,true,true,true,true,true,true);assert.deepEqual(up,{zone:b,position:TOWER2_START});assert.deepEqual(down,{zone:a,position:TOWER_RETURN});for(const d of [up,down]){assert.ok(freePoint(d.position,d.zone));assert.equal(gateFor(d.position,d.zone),null);}for(const o of obstaclesFor(b))assert.ok(!freePoint(o,b));for(const e of es){assert.ok(freePoint(e,b));assert.equal(nearestEncounter(e,[],b).id,e.id);}let p=companionTarget(TOWER2_START,b);const hero={x:0,z:-8};for(let i=0;i<120;i++)p=followCompanion(p,hero,.05,b);assert.ok(freePoint(p,b));assert.ok(Math.hypot(p.x-hero.x,p.z-hero.z)<2);}assert.equal(floorNumber('tower6'),6);assert.equal(gateFor(TOWER_ASCENT,'tower6'),'tower7');});
test('new cards, native XP, gold and full save roundtrip with exact rollback backup',()=>{const s=prepared(),raw=JSON.stringify({schema:13,...s}),m=new Map([[SAVE_KEY,raw]]),port={getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,v)};for(const [zone,es] of [['tower5',TOWER5_ENCOUNTERS],['tower6',TOWER6_ENCOUNTERS]]){s.zone=zone;s.position={...TOWER2_START};s.battle=act(createBattle(es[0].id,s.progress,s.team,s.health,s.bag.equipment),'guard');assert.deepEqual(decodeSave(encodeSave(s)),s);s.battle=null;for(const e of es){const xp=s.progress.xp,gold=goldBalance(s.bag,s.progress),b=win(s,e.id);assert.equal(s.progress.xp,xp+XP_REWARDS[e.id]);assert.equal(goldBalance(s.bag,s.progress),gold+XP_REWARDS[e.id]/2);assert.equal(scaledBeast(e.id,s.progress).level,e.level);assert.equal(claimVictory(s.progress,b),s.progress);}}assert.ok(writeSave(port,s));assert.equal(m.get(SAVE_KEY+'.v0.0.25-backup'),raw);assert.deepEqual(decodeSave(m.get(SAVE_KEY)),s);assert.ok(writeSave(port,s));assert.equal(m.get(SAVE_KEY+'.v0.0.25-backup'),raw);const invalid=freshSnapshot();invalid.zone='tower6';assert.throws(()=>decodeSave(encodeSave(invalid)));});
test('thorn heals from actual HP damage against a weakened opponent only',()=>{let b=setup('thorn',100);b.tactics.enemy.weak=2;const n=act(b,'attack');assert.ok(n.log.some(x=>x.includes('Терновый пир')));assert.ok(!act(setup('thorn',100),'attack').log.some(x=>x.includes('Терновый пир')));b.tactics.enemy.shield=125;assert.ok(!act(b,'attack').log.some(x=>x.includes('Терновый пир')));});
test('ray guard restores two energy, capped at four',()=>{const b=setup('ray');b.energy=1;b.team[0].energy=1;const n=act(b,'guard');assert.equal(n.energy,3);assert.ok(n.log.some(x=>x.includes('Грозовой резерв')));assert.equal(act(n,'guard').energy,4);});
test('tide regenerates only after first shield break',()=>{let b=setup('tide',150);state(b).shield=1;let n=act(b,'guard');assert.equal(state(n).used,true);assert.equal(state(n).regen,2);assert.ok(n.log.some(x=>x.includes('Панцирь прилива')));state(n).shield=1;n=act(n,'guard');assert.equal(state(n).regen,1);});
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
function win(s,id){let b=createBattle(id,s.progress,s.team,s.health,s.bag.equipment);b.tactics=freshTactics(b);b.tactics.enemyEnergy=0;b=act({...b,enemyHp:1},'attack');if(id==='basalt')b=act(b,'attack');assert.equal(b.status,'victory');s.progress=claimVictory(s.progress,b);s.bag=rewardTrophy(s.bag,id);s.cleared.push(id);}
function ready(){const s=freshSnapshot('clearing');for(const r of RESOURCES)s.bag=gather(s.bag,r.id,r);for(const id of ids(8))win(s,id);s.bag=craft(s.bag,'claws',FORGE);return s;}
test('ninth floor requires all eight previous seals and is safe both ways',()=>{assert.equal(ninthFloorUnlocked(ids(7)),false);assert.equal(ninthFloorUnlocked(ids(8)),true);assert.equal(travelDestination(TOWER_ASCENT,'tower8',true,true,true,true,true,true,true,true,false),null);const up=travelDestination(TOWER_ASCENT,'tower8',true,true,true,true,true,true,true,true,true);assert.deepEqual(up,{zone:'tower9',position:TOWER2_START});assert.deepEqual(travelDestination(TOWER_EXIT,'tower9',true,true,true,true,true,true,true,true,true),{zone:'tower8',position:TOWER_RETURN});assert.equal(gateFor(TOWER_ASCENT,'tower9'),'tower10');for(const e of encountersFor('tower9')){assert.ok(freePoint(e,'tower9'));assert.equal(nearestEncounter(e,[],'tower9').id,e.id);}});
test('floor nine cannot be fast travelled until both guardians defeated; safe entry from outside',()=>{const s=ready();assert.equal(towerFastDestination('clearing',TOWER_GATE,9,s.progress.defeated,s.bag.crafted),null);win(s,'eclipse');assert.equal(clearedTowerFloors(s.progress.defeated),8);win(s,'iron');assert.equal(clearedTowerFloors(s.progress.defeated),9);for(const z of TOWER_ZONES.filter(z=>z!=='tower9')){const d=towerFastDestination(z,START,9,s.progress.defeated,s.bag.crafted);assert.equal(d.zone,'tower9');assert.ok(freePoint(d.position,d.zone));assert.equal(gateFor(d.position,d.zone),null);}assert.deepEqual(towerFastDestination('clearing',TOWER_GATE,9,s.progress.defeated,s.bag.crafted),{zone:'tower9',position:TOWER_RETURN});});
test('floor nine save, backup from V0.0.28 and one-time rewards',()=>{const s=ready();s.zone='tower8';s.position={...TOWER_RETURN};const old=JSON.stringify({schema:13,...s}),m=new Map([[SAVE_KEY,old]]),port={getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,v)};s.zone='tower9';s.position={...TOWER2_START};assert.ok(writeSave(port,s));assert.equal(m.get(SAVE_KEY+'.v0.0.28-backup'),old);for(const e of encountersFor('tower9'))win(s,e.id);assert.ok(writeSave(port,s));assert.equal(m.get(SAVE_KEY+'.v0.0.28-backup'),old);assert.deepEqual(decodeSave(m.get(SAVE_KEY)),s);const invalid=freshSnapshot();invalid.zone='tower9';assert.throws(()=>decodeSave(encodeSave(invalid)));});
test('eclipse regains energy only on first direct HP damage to a vulnerable target',()=>{let b=createBattle('stone',0,'eclipse');b.tactics=freshTactics(b);b.tactics.enemyEnergy=0;b.tactics.enemy.vulnerable=2;b.enemyHp=b.enemy.hp=1000;b.energy=b.team[0].energy=2;const n=act(b,'skill');assert.equal(n.energy,2);assert.ok(n.tactics.allies.eclipse.used);assert.ok(n.log.some(x=>x.includes('Печать затмения')));const q=act(n,'attack');assert.equal(q.energy,3);assert.equal(q.log.filter(x=>x.includes('Печать затмения')).length,1);});
test('iron counters once when guarding and taking HP damage',()=>{let b=createBattle('stone',0,'iron');b.tactics=freshTactics(b);b.tactics.enemyEnergy=0;b.enemy.attack=100;b.enemyHp=b.enemy.hp=1000;const n=act(b,'guard');assert.ok(n.allyHp<b.allyHp);assert.ok(n.tactics.allies.iron.used);assert.ok(n.log.some(x=>x.includes('Железный отпор')));const q=act(n,'guard');assert.equal(q.log.filter(x=>x.includes('Железный отпор')).length,1);});
}

// ===== visual-phases =====
{
const {test} = _module0;
const assert = _module1.default;
const {createBattle,act,switchBeast,freshTactics} = _module6;
const {encodeSave,decodeSave,freshSnapshot} = _module2;
const collect=(b,action)=>{const phases=[];const next=act(b,action,p=>phases.push(p));return {next,phases};};
test('visual observer does not change results or mutate original battle',()=>{const b=createBattle('stone',0,'spark');const copy=structuredClone(b);const {next,phases}=collect(b,'skill');assert.deepEqual(next,act(b,'skill'));assert.deepEqual(b,copy);assert.deepEqual(phases.map(p=>p.side),['ally','enemy']);assert.equal(phases[0].action,'skill');assert.equal(phases[0].title,'Грозовой разряд');assert.equal(phases[1].allyHp,next.allyHp);assert.equal(phases[1].enemyHp,next.enemyHp);assert.equal(phases.reduce((v,p)=>v+p.allyDelta,0),next.allyHp-b.allyHp);assert.equal(phases.reduce((v,p)=>v+p.enemyDelta,0),next.enemyHp-b.enemyHp);});
test('blocked skill emits no phases, lethal strike has no retaliatory phase',()=>{const b=createBattle('moss');const {next,phases}=collect({...b,enemyHp:1},'attack');assert.equal(next.status,'victory');assert.equal(phases.length,1);assert.equal(phases[0].enemyDelta,-1);const blocked=collect({...b,energy:0,team:b.team.map(f=>({...f,energy:0}))},'heavy');assert.equal(blocked.phases.length,0);});
test('frozen ally emits skip, not an imaginary attack',()=>{const b=createBattle('stone');b.tactics=freshTactics(b);b.tactics.allies.aqua.freeze=1;b.tactics.allies.aqua.freezeLock=3;const {phases,next}=collect(b,'heavy');assert.equal(phases[0].action,'skip');assert.equal(phases[0].attack,false);assert.equal(phases[0].enemyDelta,0);assert.equal(next.energy,4);});
test('shield-only ward, reflected damage and passive event come from engine',()=>{const b=createBattle('stone',0,'sentinel');const {phases,next}=collect(b,'ward');assert.equal(phases[0].attack,false);assert.ok(phases[0].allyShieldDelta>0);assert.ok(phases[1].passives.some(x=>x.includes('Преломление')));assert.ok(phases[1].enemyDelta<0);assert.equal(phases[1].allyCombat.shield,next.tactics.allies.sentinel.shield);assert.ok(phases[0].allyCombat.shield>phases[1].allyCombat.shield);});
test('switch phases respect free gale switch and actual shield transfer',()=>{let b=createBattle('stone',0,['gale','aqua']);let phases=[];let next=switchBeast(b,'aqua',p=>phases.push(p));assert.equal(phases.length,1);assert.equal(phases[0].action,'switch');assert.equal(next.turn,b.turn);assert.ok(phases[0].passives.some(x=>x.includes('Попутный ветер')));b=createBattle('stone',0,['glacier','aqua']);phases=[];next=switchBeast(b,'aqua',p=>phases.push(p));assert.equal(phases.length,2);assert.ok(phases[0].allyShieldDelta>0);assert.deepEqual(next,switchBeast(b,'aqua'));});
test('animation events never enter save and battle result restores exactly',()=>{const s=freshSnapshot('clearing');const {next,phases}=collect(createBattle('stone'),'heavy');assert.ok(phases.length);s.battle=next;const raw=encodeSave(s);assert.ok(!raw.includes('allyDelta'));assert.deepEqual(decodeSave(raw),s);});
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
test('Exploration: schema 17 slot stays byte-exact and active battle survives migration',()=>{const s=freshSnapshot('clearing');s.battle={..._module6.createBattle('moss',s.progress),captureRoll:.3,lootRoll:.4};const raw=JSON.stringify({schema:17,...s});const m=new Map([[PRE_EXPLORATION_SAVE_KEY,raw]]),port={getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,v)};const loaded=loadSave(port);assert.equal(loaded.status,'loaded');assert.deepEqual(loaded.snapshot,s);assert.ok(writeSave(port,loaded.snapshot));assert.equal(m.get(PRE_EXPLORATION_SAVE_KEY),raw);assert.equal(JSON.parse(m.get(SAVE_KEY)).schema,19);assert.deepEqual(loadSave(port).snapshot,s);});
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
function veteran(){const s=freshSnapshot('clearing');for(const id of Object.keys(XP_REWARDS).slice(0,12)){const b={...createBattle(id,s.progress),status:'victory',enemyHp:0,captureRoll:0,lootRoll:0};s.bag=_module10.grantHuntLoot(s.bag,s.progress,b);s.progress=claimVictory(s.progress,b);}return s;}
test('Summoner: earned points are deterministic at level thresholds and capped',()=>{for(const [l,n] of [[1,0],[2,0],[3,1],[5,1],[6,2],[9,3],[24,8],[27,9],[40,9]])assert.equal(talentPoints(atLevel(l)),n);});
test('Summoner: rank purchase is immutable, sequential and bounded by shared points',()=>{const p=atLevel(6),b=freshSnapshot().bag;assert.equal(learnTalent(b,atLevel(2),'assault',false),b);assert.equal(learnTalent(b,p,'fake',false),b);const a=learnTalent(b,p,'assault',false);assert.equal(b.summoner,undefined);assert.equal(a.summoner.ranks.assault,1);const c=learnTalent(a,p,'ward',false);assert.equal(spentPoints(c.summoner),2);assert.equal(learnTalent(c,p,'balance',false),c);const max=learned(b,atLevel(24),'assault');assert.equal(learnTalent(max,atLevel(24),'assault',false),max);});
test('Summoner: one specialization requires rank 3 and cannot be overwritten',()=>{const p=atLevel(18);let b=learned(freshSnapshot().bag,p,'assault',2);assert.equal(chooseSpecialization(b,p,'assault',false),b);b=learnTalent(b,p,'assault',false);assert.equal(chooseSpecialization(b,atLevel(8),'assault',false),b);b=chooseSpecialization(b,p,'assault',false);b=learned(b,p,'ward');assert.equal(chooseSpecialization(b,p,'ward',false),b);assert.deepEqual(summonerBonus(b.summoner),{attack:5,defense:3});});
test('Summoner: every specialization contributes exactly its documented bonus',()=>{const p=atLevel(9);for(const [path,bonus] of [['assault',{attack:5,defense:0}],['ward',{attack:0,defense:5}],['balance',{attack:3,defense:2}]]){const b=chooseSpecialization(learned(freshSnapshot().bag,p,path),p,path,false);assert.deepEqual(summonerBonus(b.summoner),bonus);assert.ok(validSummoner(b.summoner,p));}});
test('Summoner: all operations blocked during combat; free respec preserves all other fields',()=>{const s=veteran(),p=s.progress;let b=learned(s.bag,p,'assault');assert.equal(learnTalent(b,p,'ward',true),b);assert.equal(chooseSpecialization(b,p,'assault',true),b);b=chooseSpecialization(b,p,'assault',false);assert.equal(resetTalents(b,true),b);assert.deepEqual(resetTalents(b,false),s.bag);assert.deepEqual(summonerBonus(),{attack:0,defense:0});});
test('Summoner: all team members receive additive bonuses, not enemies or HP/energy',()=>{const s=veteran(),ids=['aqua','moss','ember'],b=chooseSpecialization(learned(s.bag,s.progress,'ward'),s.progress,'ward',false),bonus=summonerBonus(b.summoner);const a=createBattle('moss',s.progress,ids,{aqua:11},b.equipment,b.gearUpgrades),c=createBattle('moss',s.progress,ids,{aqua:11},b.equipment,b.gearUpgrades,bonus);assert.deepEqual(a.enemy,c.enemy);for(let i=0;i<ids.length;i++){assert.equal(c.team[i].beast.attack,a.team[i].beast.attack+bonus.attack);assert.equal(c.team[i].beast.defense,a.team[i].beast.defense+bonus.defense);assert.equal(c.team[i].hp,a.team[i].hp);assert.equal(c.team[i].beast.hp,a.team[i].beast.hp);assert.equal(c.team[i].energy,a.team[i].energy);}assert.deepEqual(createBattle('moss',s.progress,ids,{aqua:11},b.equipment,b.gearUpgrades,summonerBonus()),a);});
test('Summoner: bonuses stack with gear without mutating base stats',()=>{const s=veteran(),equipment={aqua:{weapon:'claws'}},upgrades={claws:2};const a=createBattle('moss',s.progress,'aqua',{},equipment,upgrades);const b=createBattle('moss',s.progress,'aqua',{},equipment,upgrades,{attack:3,defense:2});assert.equal(b.ally.attack,a.ally.attack+3);assert.equal(b.ally.defense,a.ally.defense+2);assert.equal(b.ally.hp,scaledBeast('aqua',s.progress).hp);assert.deepEqual(createBattle('moss',s.progress,'aqua',{},equipment,upgrades),a);});
test('Summoner: save restores talents and exact boosted active battle',()=>{const s=veteran();s.bag=chooseSpecialization(learned(s.bag,s.progress,'assault'),s.progress,'assault',false);s.team=['aqua','moss'];s.battle=act({...createBattle('moss',s.progress,s.team,s.health,s.bag.equipment,s.bag.gearUpgrades,summonerBonus(s.bag.summoner)),captureRoll:.4,lootRoll:.5},'guard');assert.deepEqual(decodeSave(encodeSave(s)),s);const forged=structuredClone(s);forged.battle.team[0].beast.attack=99999;assert.equal(decodeSave(encodeSave(forged)).battle.team[0].beast.attack,s.battle.team[0].beast.attack);});
test('Summoner: invalid ranks, overspending and invalid specializations rejected',()=>{const s=veteran();for(const bad of [{ranks:{assault:4,ward:0,balance:0},specialization:null},{ranks:{assault:3,ward:3,balance:3},specialization:null},{ranks:{assault:0,ward:0,balance:0},specialization:'ward'},{ranks:{assault:0,ward:0,balance:0},specialization:'fake'},{ranks:{assault:-1,ward:0,balance:0},specialization:null},{ranks:{assault:1.5,ward:0,balance:0},specialization:null},{ranks:{assault:0,ward:0,balance:0,fake:0},specialization:null}])assert.throws(()=>decodeSave(encodeSave({...s,bag:{...s.bag,summoner:bad}})));assert.throws(()=>decodeSave(JSON.stringify({schema:18,...s,bag:{...s.bag,summoner:emptySummoner()}})));});
test('Summoner: schema 18 exploration and active fight migrate without losing prior slot',()=>{const s=veteran();for(const w of exploration43.WAYPOINTS)s.bag=exploration43.discover(s.bag,w.id,w,w.zone);const t=exploration43.TREASURES[0];s.bag=exploration43.discover(s.bag,t.id,t,t.zone);s.battle={...createBattle('moss',s.progress),captureRoll:.2,lootRoll:.3};const raw=JSON.stringify({schema:18,...s}),m=new Map([[PRE_SUMMONER_SAVE_KEY,raw]]),port={getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,v)};const result=loadSave(port);assert.equal(result.status,'loaded');assert.deepEqual(result.snapshot,s);assert.equal(result.snapshot.bag.summoner,undefined);assert.ok(writeSave(port,result.snapshot));assert.equal(m.get(PRE_SUMMONER_SAVE_KEY),raw);assert.equal(JSON.parse(m.get(SAVE_KEY)).schema,19);assert.deepEqual(loadSave(port).snapshot,s);});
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
test('Stability: settings default and invalid records normalize without altering game saves',()=>{const {m,port}=memory([[SAVE_KEY,'untouched'],[SETTINGS_KEY,'bad json']]);assert.deepEqual(loadSettings(port),DEFAULT_SETTINGS);assert.deepEqual(normalizeSettings({quality:'ultra',motion:3,showTrackers:'false'}),DEFAULT_SETTINGS);assert.ok(writeSettings(port,{quality:'low',motion:'reduced',showTrackers:false}));assert.deepEqual(loadSettings(port),{quality:'low',motion:'reduced',showTrackers:false});assert.equal(m.get(SAVE_KEY),'untouched');});
test('Stability: settings storage errors recover and do not claim success',()=>{const port={getItem(){throw Error('disabled')},setItem(){throw Error('disabled')}};assert.deepEqual(loadSettings(port),DEFAULT_SETTINGS);assert.equal(writeSettings(port,DEFAULT_SETTINGS),false);});
test('Stability: low graphics lowers resolution cap and disables shadows and AA; system motion honored',()=>{assert.deepEqual(renderSettings('standard',3),{pixelRatio:1.7,shadows:true,antialias:true});assert.deepEqual(renderSettings('low',3),{pixelRatio:1,shadows:false,antialias:false});assert.equal(renderSettings('low',.8).pixelRatio,.8);assert.equal(renderSettings('standard',NaN).pixelRatio,1);assert.equal(reducedMotion(DEFAULT_SETTINGS,true),true);assert.equal(reducedMotion(DEFAULT_SETTINGS,false),false);assert.equal(reducedMotion({...DEFAULT_SETTINGS,motion:'reduced'},false),true);});
test('Stability: export roundtrips an actual live snapshot, including battle and rolls',()=>{const s=freshSnapshot('clearing');s.battle=_module6.act({..._module6.createBattle('moss',s.progress),captureRoll:.15,lootRoll:.25},'guard');assert.deepEqual(readImport(exportSnapshot(s)),s);assert.deepEqual(readImport('\uFEFF'+exportSnapshot(s)),s);});
test('Stability: invalid, future schema, oversized and inconsistent import leaves all bytes intact',()=>{const s=freshSnapshot(),raw=exportSnapshot(s);const {m,port}=memory([[SAVE_KEY,raw],[IMPORT_BACKUP_KEY,'previous']]);const before=[...m];for(const bad of ['{','null',JSON.stringify({schema:999,...s}),JSON.stringify({schema:19,...s,team:['fake']}),' '.repeat(MAX_IMPORT_BYTES+1)]){assert.throws(()=>readImport(bad));assert.equal(replaceSave(port,bad,s),false);assert.deepEqual([...m],before);}});
test('Stability: import backs up current live position, keeps old slot and settings, then loads incoming',()=>{const old=freshSnapshot(),current=freshSnapshot('clearing'),incoming=freshSnapshot();incoming.bag=exploration43.discover(incoming.bag,exploration43.WAYPOINTS[0].id,exploration43.WAYPOINTS[0],'city');const raw=exportSnapshot(old),{m,port}=memory([[SAVE_KEY,raw],[PRE_STABILITY_SAVE_KEY,raw],[SETTINGS_KEY,'settings']]);assert.ok(replaceSave(port,exportSnapshot(incoming),current));assert.deepEqual(decodeSave(m.get(IMPORT_BACKUP_KEY)),current);assert.deepEqual(loadSave(port).snapshot,incoming);assert.equal(m.get(PRE_STABILITY_SAVE_KEY),raw);assert.equal(m.get(SETTINGS_KEY),'settings');});
test('Stability: backup is itself importable to restore pre-import progress',()=>{const a=freshSnapshot('clearing'),b=freshSnapshot();const {m,port}=memory([[SAVE_KEY,exportSnapshot(a)]]);assert.ok(replaceSave(port,exportSnapshot(b),a));const backup=m.get(IMPORT_BACKUP_KEY);assert.ok(replaceSave(port,backup,b));assert.deepEqual(loadSave(port).snapshot,a);assert.deepEqual(readImport(m.get(IMPORT_BACKUP_KEY)),b);});
test('Stability: storage refusal to write backup or new save never replaces current save',()=>{const a=freshSnapshot(),b=freshSnapshot('clearing'),raw=exportSnapshot(a);for(const denied of [IMPORT_BACKUP_KEY,SAVE_KEY]){const {m,port}=memory([[SAVE_KEY,raw]]);const fail={...port,setItem:(k,v)=>{if(k===denied)throw Error('quota');port.setItem(k,v);}};assert.equal(replaceSave(fail,exportSnapshot(b),a),false);assert.equal(m.get(SAVE_KEY),raw);}});
test('Stability: recovering from invalid local save preserves its exact bytes before replacing',()=>{const raw='unreadable original',s=freshSnapshot();const {m,port}=memory([[PRE_STABILITY_SAVE_KEY,raw]]);assert.equal(loadSave(port).status,'invalid');assert.ok(replaceSave(port,exportSnapshot(s),null));assert.equal(m.get(IMPORT_BACKUP_KEY),raw);assert.equal(m.get(PRE_STABILITY_SAVE_KEY),raw);assert.deepEqual(loadSave(port).snapshot,s);});
test('Stability: old schema 19 slot remains byte-exact and supports independent rollback',()=>{const s=freshSnapshot('clearing');s.battle={..._module6.createBattle('moss',s.progress),captureRoll:.2,lootRoll:.3};const raw=encodeSave(s),{m,port}=memory([[PRE_STABILITY_SAVE_KEY,raw]]);assert.deepEqual(loadSave(port).snapshot,s);assert.ok(writeSave(port,loadSave(port).snapshot));assert.equal(m.get(PRE_STABILITY_SAVE_KEY),raw);assert.equal(JSON.parse(m.get(SAVE_KEY)).schema,19);assert.deepEqual(loadSave(port).snapshot,s);});
test('Stability: import older supported schema and re-encode as 19',()=>{const s=freshSnapshot('clearing'),{m,port}=memory();assert.ok(replaceSave(port,JSON.stringify({schema:18,...s}),null));assert.equal(JSON.parse(m.get(SAVE_KEY)).schema,19);assert.deepEqual(loadSave(port).snapshot,s);});
test('Stability: UI guards import reload against pagehide autosave; settings pause world',()=>{const app=_module8.readFileSync(new URL('../src/App.tsx',import.meta.url),'utf8'),world=_module8.readFileSync(new URL('../src/components/World.tsx',import.meta.url),'utf8');assert.match(app,/const paused=[^;]*settingsOpen/);assert.match(app,/const flush=\(force=false\)=>\{if\(replacingSave.current\)return/);assert.match(app,/replacingSave.current=true;if\(!replaceSave/);assert.match(app,/window.location.reload\(\)/);assert.match(world,/if\(document.hidden\)\{last=now;keys.clear\(\)/);assert.match(world,/live.length!==lastLive.length/);});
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
test('Chronicle series: all 27 IDs have distinct, stable printed numbers',()=>{
 assert.deepEqual(Object.keys(CARD_NUMBERS).sort(),Object.keys(BEASTS).sort());
 assert.deepEqual(Object.values(CARD_NUMBERS).sort((a,b)=>a-b),Array.from({length:27},(_,i)=>i+1));
 assert.equal(CARD_SET,'SC');assert.equal(cardNumber('aqua'),'SC 001');assert.equal(cardNumber('aether'),'SC 027');assert.ok(Object.isFrozen(CARD_NUMBERS));
});
test('Chronicle series: six explicit rarity ranks and six element sigils',()=>{
 const rarities=['Обычный','Необычный','Редкий','Эпический','Легендарный','Мифический'];
 assert.deepEqual(rarities.map(rarityRank),[1,2,3,4,5,6]);assert.equal(rarityRank('unknown'),1);
 assert.deepEqual(Object.keys(ELEMENT_SIGILS).sort(),Object.keys(ELEMENT_NAMES).sort());assert.equal(new Set(Object.values(ELEMENT_SIGILS)).size,6);
 for(const b of Object.values(BEASTS))assert.ok(rarities.includes(b.rarity));
});
test('Chronicle series: all six vector plates are local and wired to element selectors',()=>{
 const css=read('src/styles/main.scss'),assets=[];
 for(const el of Object.keys(ELEMENT_NAMES)){
  const svg=read(`src/assets/cards/${el}.svg`);assets.push(svg);
  assert.ok(css.includes(`.summon-card[data-element='${el}'] .summon-card-art{background-image:url('../assets/cards/${el}.svg');}`));
  assert.match(svg,/viewBox="0 0 600 480"/);assert.doesNotMatch(svg,/<script|<image|<foreignObject|\bhref=/i);
 }
 assert.equal(new Set(assets).size,6);
});
test('Chronicle series: shared card component retains dynamic stats, loadout, skills and reward wiring',()=>{
 const card=read('src/components/BeastCard.tsx');assert.match(card,/cardNumber\(id\)/);assert.match(card,/rarityRank\(beast.rarity\)/);assert.match(card,/cardPresentation\(id,progress,gear,upgrades\)/);assert.match(card,/BeastArt[^>]*gear=\{gear\}/);assert.match(card,/skills.map/);assert.match(card,/hp\?\?beast.hp/);
 assert.match(read('src/components/Collection.tsx'),/<BeastCard/);assert.match(read('src/components/CardReveal.tsx'),/<BeastCard/);
});
}

// V0.1.1: first locally bundled illustrations; equipment uses the live SVG.
{
const {test}=_module0,assert=_module1.default,{readFileSync}=_module8;
const {cardPortrait}=await import('../src/components/portraitAssets.ts');
const read=path=>readFileSync(new URL('../'+path,import.meta.url),'utf8');
test('Portraits: all twenty-seven beasts have local WebP assets',()=>{
 const ids=Object.keys(_module6.BEASTS).filter(id=>cardPortrait(id));
 assert.deepEqual(ids.sort(),['aether','aqua','basalt','cinder','eclipse','ember','fern','frost','gale','glacier','harpy','iron','leviathan','moon','moss','obsidian','phoenix','quartz','ray','scarab','sentinel','spark','stone','storm','thorn','tide','wisp']);
 const assets=ids.map(id=>{const url=new URL(cardPortrait(id));assert.equal(url.protocol,'file:');assert.ok(url.pathname.endsWith(`/src/assets/portraits/${id}.webp`));const data=readFileSync(url);assert.equal(data.toString('ascii',0,4),'RIFF');assert.equal(data.toString('ascii',8,12),'WEBP');assert.ok(data.length>10000&&data.length<500000);return data.toString('base64');});
 assert.equal(new Set(assets).size,27);
});
test('Portraits: equipment preview always retains live SVG; image error fallback remains',()=>{
 for(const id of Object.keys(_module6.BEASTS))assert.equal(cardPortrait(id,true),undefined);
 assert.equal(Object.keys(_module6.BEASTS).filter(id=>!cardPortrait(id)).length,0);
 const card=read('src/components/BeastCard.tsx'),collection=read('src/components/Collection.tsx');
 assert.match(card,/cardPortrait\(id,gearPreview\)/);assert.match(card,/portrait!==failedPortrait/);assert.match(card,/onError=\{\(\)=>setFailedPortrait/);
 assert.match(card,/<BeastArt[^>]*gear=\{gear\}/);assert.match(collection,/gearPreview=\{tab==='gear'\}/);
});
test('Portraits: reward, card data and compact geometry keep shared presentation',()=>{
 const card=read('src/components/BeastCard.tsx'),css=read('src/styles/main.scss');
 assert.match(card,/cardPresentation\(id,progress,gear,upgrades\)/);assert.match(card,/cardNumber\(id\)/);assert.match(read('src/components/CardReveal.tsx'),/<BeastCard/);
 assert.match(css,/\.card-reveal \.summon-card-full\{grid-template-columns:220px/);
 assert.match(css,/\.summon-card-portrait\{[^}]*height:auto;aspect-ratio:1\/2;object-fit:contain/);
});
}


// V0.1.2: fullscreen primary menus, preserving compact confirmations and SVG equipment.
{
const {test}=_module0,assert=_module1.default,{readFileSync}=_module8;
const read=path=>readFileSync(new URL('../'+path,import.meta.url),'utf8');
test('Fullscreen: eight primary menus explicitly opt in; confirmations and NPC panels stay compact',()=>{
 for(const name of ['Collection','Bestiary','SummonerProfile','WorldMap','TowerTravel','SettingsPanel'])assert.match(read(`src/components/${name}.tsx`),/className="overlay-panel panel fullscreen-menu /);
 const app=read('src/App.tsx');for(const name of ['inventory-panel','quest-journal'])assert.ok(app.includes(`overlay-panel panel fullscreen-menu ${name}`));
 for(const name of ['reset-panel','city-dialog'])assert.ok(app.includes(`overlay-panel panel ${name}`));assert.doesNotMatch(read('src/components/Forge.tsx'),/fullscreen-menu/);
});
test('Fullscreen: viewport bounds, independent scrolling, sticky close and responsive collection',()=>{
 const css=read('src/styles/main.scss');assert.match(css,/\.overlay-panel\.fullscreen-menu\{position:fixed;inset:0;[^}]*width:100%;height:100dvh;max-width:none;max-height:none;transform:none;/);assert.match(css,/\.fullscreen-menu \.overlay-head\{position:sticky;top:0;/);assert.match(css,/\.fullscreen-menu \.collection-body\{flex:1;min-height:0;/);assert.match(css,/\.fullscreen-menu \.compact-cards\{grid-template-columns:repeat\(auto-fill/);
});
test('Fullscreen: world stays paused and new close shortcuts and keyboard focus are wired',()=>{
 const app=read('src/App.tsx');assert.match(app,/const paused=[^;]*collection\|\|inventory[^;]*journal/);assert.match(app,/if\(e.key==='Escape'&&openOverlay!=='bestiary'\)\{\s*e.preventDefault\(\);showTopPanel\(null\)/);assert.match(app,/menu.querySelector<HTMLElement>\('\.overlay-head button'\)\?\?focusable\(\)\[0\]/);assert.match(app,/document.removeEventListener\('keydown',trap\)/);assert.match(app,/previous\?\.isConnected\)previous.focus/);
});
test('Portraits: full, compact and reward portraits all contain instead of crop; meta is outside the picture',()=>{
 const css=read('src/styles/main.scss');const rules=[...css.matchAll(/([^{}]*\.summon-card-portrait)\{([^}]*)\}/g)];assert.equal(rules.length,1);for(const [,selector,body] of rules)assert.match(body,/object-fit:contain/,selector);assert.match(css,/\.summon-card-illustrated \.summon-card-meta\{position:relative;inset:auto/);assert.match(read('src/components/BeastCard.tsx'),/loading=\{compact\?'lazy':'eager'\}/);
});
}

// V0.1.3: portrait coverage follows the stable printed catalogue order.
{
const {test}=_module0,assert=_module1.default;
const {cardPortrait}=await import('../src/components/portraitAssets.ts');
const {CARD_NUMBERS}=await import('../src/game/cardIdentity.ts');
test('Portraits: SC 001–027 are illustrated',()=>{
 for(const [id,number] of Object.entries(CARD_NUMBERS)){
  assert.equal(Boolean(cardPortrait(id)),number<=27,id);
  assert.equal(cardPortrait(id,true),undefined,id);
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
  assert.equal(CARD_NUMBERS[id],number);assert.equal(_module6.BEASTS[id].element,element);assert.equal(cardPortrait(id,true),undefined);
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
  assert.equal(CARD_NUMBERS[id],number);assert.equal(_module6.BEASTS[id].element,element);assert.equal(cardPortrait(id,true),undefined);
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
  assert.equal(CARD_NUMBERS[id],number);assert.equal(_module6.BEASTS[id].element,element);assert.equal(cardPortrait(id,true),undefined);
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
  assert.equal(CARD_NUMBERS[id],number);assert.equal(_module6.BEASTS[id].element,element);assert.equal(cardPortrait(id,true),undefined);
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
  assert.equal(CARD_NUMBERS[id],number);assert.equal(_module6.BEASTS[id].element,element);assert.equal(cardPortrait(id,true),undefined);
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
const {spriteAnchors}=await import('../src/components/spriteLayout.ts');
const {CARD_NUMBERS}=await import('../src/game/cardIdentity.ts');
const read=name=>readFileSync(new URL('../'+name,import.meta.url),'utf8');
test('Sprites: SC 001–027 use transparent 600×480 WebP assets',()=>{
 const ids=['aqua','moss','ember','spark','stone','gale','wisp','sentinel','fern','moon','obsidian','storm','frost','glacier','cinder','basalt','thorn','ray','tide','phoenix','quartz','harpy','scarab','leviathan','eclipse','iron','aether'];
 for(const id of Object.keys(_module6.BEASTS))assert.equal(!!spriteAnchors(id),ids.includes(id),id);
 for(const [index,id] of ids.entries()){
  assert.equal(CARD_NUMBERS[id],index+1);
  const data=readFileSync(new URL(`../src/assets/sprites/${id}.webp`,import.meta.url));
  assert.equal(data.toString('ascii',0,4),'RIFF');assert.equal(data.toString('ascii',8,12),'WEBP');
  assert.equal(data.toString('ascii',12,16),'VP8X');assert.ok(data[20]&0x10,'alpha flag');
  assert.deepEqual([data.readUIntLE(24,3)+1,data.readUIntLE(27,3)+1],[600,480]);
 }
});
test('Pilot equipment anchors keep each layer in the viewBox and independent weapon mount',()=>{
 for(const id of ['aqua','moss','ember']){
  const a=spriteAnchors(id);assert.ok(a);
  assert.equal(a.weapon[0]-a.body[0],55);assert.equal(a.weapon[1],a.body[1]);
  assert.ok(a.weapon[0]+44<=300&&a.weapon[1]-53>=0&&a.weapon[1]+46<=240);
  assert.ok(a.head[1]>=36&&a.head[0]>=24);assert.ok(a.body[0]>=40&&a.body[1]>=30);
  assert.ok(a.front[1]+12<240&&a.back[1]+12<240);
  for(const p of Object.values(a))assert.ok(p[0]>0&&p[0]<300&&p[1]>0&&p[1]<240);
 }
});
test('Shared SVG uses inline sprite data, correct equipment anchors, and legacy fallback',()=>{
 const assets=read('src/components/spriteAssets.ts');
 for(const id of ['aqua','moss','ember'])assert.ok(assets.includes(`../assets/sprites/${id}.webp?inline`));
 const art=read('src/components/BeastArt.tsx'),texture=read('src/components/spriteTexture.tsx');
 assert.match(art,/forceLegacy\|\|failedSpecies===species/);
 assert.match(art,/layout\?\?gearVisualAnchors\(species\)/);
 assert.match(art,/<image href=\{raster\}[^>]*onError=/);
 assert.ok(art.indexOf('<image href={raster}')<art.indexOf('data-gear-slot="armor"'));
 assert.match(texture,/renderToStaticMarkup\(<BeastArt/);
 assert.match(texture,/textureUrl\(id,gear,true\)/);
});
}

// V0.2.1: species-based presentation; combat state and distances are independent.
{
const {test}=_module0,assert=_module1.default,{readFileSync}=_module8;
const {BEAST_SCALE,beastScale,worldBeastLayout,battleBeastScale}=await import('../src/components/beastScale.ts');
const {spriteAnchors}=await import('../src/components/spriteLayout.ts');
const read=name=>readFileSync(new URL('../'+name,import.meta.url),'utf8');
test('Species sizes cover every beast with ordered small and large silhouettes',()=>{
 assert.deepEqual(Object.keys(BEAST_SCALE).sort(),Object.keys(_module6.BEASTS).sort());
 for(const id of Object.keys(BEAST_SCALE)){
  const s=beastScale(id);assert.ok(s>=.5&&s<=2.25);assert.ok(battleBeastScale(id)>=.43&&battleBeastScale(id)<=1);
  const w=worldBeastLayout(id),p=worldBeastLayout(id,true);assert.ok(w.width>w.height&&p.height<w.height);
  assert.ok(w.labelY>w.gemY&&w.gemY>.12+.9*w.height);assert.ok(p.labelY>.12+.9*p.height);
  assert.ok(Math.abs(p.height/w.height-.74)<1e-10);
 }
 for(const [a,b] of [['spark','moss'],['moss','ember'],['gale','stone'],['stone','basalt'],['stone','iron'],['iron','aether']]){
  assert.ok(beastScale(a)<beastScale(b));assert.ok(battleBeastScale(a)<battleBeastScale(b));assert.ok(worldBeastLayout(a,true).height<worldBeastLayout(b,true).height);
 }
 assert.equal(beastScale('unknown'),1);
});
test('World updates sprite size and label on companion change, wild gem follows species layout',()=>{
 const w=read('src/components/World.tsx');assert.match(w,/worldBeastLayout\(e.id\)/);assert.match(w,/worldBeastLayout\(currentPet.companion,true\);pet.scale.set\(layout.width,layout.height,1\)/);assert.match(w,/c.gem.position.y=c.layout.gemY/);assert.match(w,/initialPetLayout.labelY/);
 const app=read('src/App.tsx'),css=read('src/styles/main.scss');assert.match(app,/battleBeastScale\(beast.id\)/);assert.match(css,/transform-origin:50% 90%;transform:scale\(var\(--beast-scale,1\)\)/);assert.match(css,/scale\(calc\(-1 \* var\(--beast-scale,1\)\),var\(--beast-scale,1\)\)/);
});
test('SC 004–006 have inline assets and independent equipment anchors',()=>{
 const assets=read('src/components/spriteAssets.ts');
 for(const id of ['spark','stone','gale']){
  assert.ok(assets.includes(`../assets/sprites/${id}.webp?inline`));const a=spriteAnchors(id);assert.ok(a);assert.equal(a.weapon[0]-a.body[0],55);assert.equal(a.weapon[1],a.body[1]);
  assert.ok(a.weapon[0]+44<=300&&a.weapon[1]-53>=0&&a.weapon[1]+46<=240);assert.ok(a.front[1]+12<240&&a.back[1]+12<240);
 }
});
}

// V0.2.2: one image contract, no stretching/cropping of creatures, stable collection layout.
{
const {test}=_module0,assert=_module1.default,{readFileSync}=_module8;
const {cardPortrait,PORTRAIT_WIDTH,PORTRAIT_HEIGHT}=await import('../src/components/portraitAssets.ts');
const {spriteAnchors}=await import('../src/components/spriteLayout.ts');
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
 const css=read('src/styles/main.scss'),card=read('src/components/BeastCard.tsx'),collection=read('src/components/Collection.tsx');
 assert.match(card,/width=\{PORTRAIT_WIDTH\} height=\{PORTRAIT_HEIGHT\}/);
 assert.match(css,/\.summon-card-portrait\{[^}]*height:auto;aspect-ratio:1\/2;object-fit:contain/);
 assert.match(css,/\.fullscreen-menu \.compact-cards\{grid-template-columns:repeat\(auto-fill/);
 assert.match(card,/className="summon-card-details"/);assert.match(css,/\.summon-card-details\{display:grid;align-content:start/);
 assert.match(collection,/className="collection-card-membership gold"/);
});
test('SC 007–009 have inline sprites and safe independent equipment anchors',()=>{
 const assets=read('src/components/spriteAssets.ts');for(const id of ['wisp','sentinel','fern']){
  assert.ok(assets.includes(`../assets/sprites/${id}.webp?inline`));const a=spriteAnchors(id);assert.ok(a);assert.equal(a.weapon[0]-a.body[0],55);assert.equal(a.weapon[1],a.body[1]);
  assert.ok(a.weapon[0]+44<=300&&a.weapon[1]-53>=0&&a.weapon[1]+46<=240);assert.ok(a.front[1]+12<240&&a.back[1]+12<240);
 }
});
}

// V0.2.3: keep the common canvas and species scale, with distinct gear anchors.
{
const {test}=_module0,assert=_module1.default,{readFileSync}=_module8;
const {spriteAnchors}=await import('../src/components/spriteLayout.ts');
const {beastScale}=await import('../src/components/beastScale.ts');
test('SC 010–012 have inline sprites, safe anchors and retained species scale',()=>{
 const assets=readFileSync(new URL('../src/components/spriteAssets.ts',import.meta.url),'utf8');
 for(const [id,scale] of [['moon',1.10],['obsidian',1.68],['storm',1.35]]){
  assert.ok(assets.includes(`../assets/sprites/${id}.webp?inline`));const a=spriteAnchors(id);assert.ok(a);assert.equal(beastScale(id),scale);
  assert.equal(a.weapon[0]-a.body[0],55);assert.equal(a.weapon[1],a.body[1]);
  assert.ok(a.weapon[0]+44<=300&&a.weapon[1]-53>=0&&a.weapon[1]+46<=240);assert.ok(a.front[1]+12<240&&a.back[1]+12<240);
  for(const point of Object.values(a))assert.ok(point[0]>0&&point[0]<300&&point[1]>0&&point[1]<240);
 }
});
}

// V0.2.4: SC 013–015, established size and inline/gear contracts.
{
const {test}=_module0,assert=_module1.default,{readFileSync}=_module8;
const {spriteAnchors}=await import('../src/components/spriteLayout.ts');
const {beastScale}=await import('../src/components/beastScale.ts');
const {CARD_NUMBERS}=await import('../src/game/cardIdentity.ts');
test('SC 013–015 have inline sprites, safe anchors and retained species scale',()=>{
 const assets=readFileSync(new URL('../src/components/spriteAssets.ts',import.meta.url),'utf8');
 for(const [id,n,scale] of [['frost',13,1.22],['glacier',14,1.62],['cinder',15,1.08]]){
  assert.equal(CARD_NUMBERS[id],n);assert.ok(assets.includes(`../assets/sprites/${id}.webp?inline`));const a=spriteAnchors(id);assert.ok(a);assert.equal(beastScale(id),scale);
  assert.equal(a.weapon[0]-a.body[0],55);assert.equal(a.weapon[1],a.body[1]);
  assert.ok(a.weapon[0]+44<=300&&a.weapon[1]-53>=0&&a.weapon[1]+46<=240);assert.ok(a.front[1]+12<240&&a.back[1]+12<240);
  for(const point of Object.values(a))assert.ok(point[0]>0&&point[0]<300&&point[1]>0&&point[1]<240);
 }
});
}

// V0.2.5: SC 016–018, established size and inline/gear contracts.
{
const {test}=_module0,assert=_module1.default,{readFileSync}=_module8;
const {spriteAnchors}=await import('../src/components/spriteLayout.ts');
const {beastScale}=await import('../src/components/beastScale.ts');
const {CARD_NUMBERS}=await import('../src/game/cardIdentity.ts');
test('SC 016–018 have inline sprites, safe anchors and retained species scale',()=>{
 const assets=readFileSync(new URL('../src/components/spriteAssets.ts',import.meta.url),'utf8');
 for(const [id,n,scale] of [['basalt',16,2.08],['thorn',17,1.52],['ray',18,1.42]]){
  assert.equal(CARD_NUMBERS[id],n);assert.ok(assets.includes(`../assets/sprites/${id}.webp?inline`));const a=spriteAnchors(id);assert.ok(a);assert.equal(beastScale(id),scale);
  assert.equal(a.weapon[0]-a.body[0],55);assert.equal(a.weapon[1],a.body[1]);
  assert.ok(a.weapon[0]+44<=300&&a.weapon[1]-53>=0&&a.weapon[1]+46<=240);assert.ok(a.front[1]+12<240&&a.back[1]+12<240);
  for(const point of Object.values(a))assert.ok(point[0]>0&&point[0]<300&&point[1]>0&&point[1]<240);
 }
});
}

// V0.2.6: SC 019–021, established size and inline/gear contracts.
{
const {test}=_module0,assert=_module1.default,{readFileSync}=_module8;
const {spriteAnchors}=await import('../src/components/spriteLayout.ts');
const {beastScale}=await import('../src/components/beastScale.ts');
const {CARD_NUMBERS}=await import('../src/game/cardIdentity.ts');
test('SC 019–021 have inline sprites, safe anchors and retained species scale',()=>{
 const assets=readFileSync(new URL('../src/components/spriteAssets.ts',import.meta.url),'utf8');
 for(const [id,n,scale] of [['tide',19,1.55],['phoenix',20,1.68],['quartz',21,1.78]]){
  assert.equal(CARD_NUMBERS[id],n);assert.ok(assets.includes(`../assets/sprites/${id}.webp?inline`));const a=spriteAnchors(id);assert.ok(a);assert.equal(beastScale(id),scale);
  assert.equal(a.weapon[0]-a.body[0],55);assert.equal(a.weapon[1],a.body[1]);
  assert.ok(a.weapon[0]+44<=300&&a.weapon[1]-53>=0&&a.weapon[1]+46<=240);assert.ok(a.front[1]+12<240&&a.back[1]+12<240);
  for(const point of Object.values(a))assert.ok(point[0]>0&&point[0]<300&&point[1]>0&&point[1]<240);
 }
});
}

// V0.2.7: SC 022–024, established size and inline/gear contracts.
{
const {test}=_module0,assert=_module1.default,{readFileSync}=_module8;
const {spriteAnchors}=await import('../src/components/spriteLayout.ts');
const {beastScale}=await import('../src/components/beastScale.ts');
const {CARD_NUMBERS}=await import('../src/game/cardIdentity.ts');
test('SC 022–024 have inline sprites, safe anchors and retained species scale',()=>{
 const assets=readFileSync(new URL('../src/components/spriteAssets.ts',import.meta.url),'utf8');
 for(const [id,n,scale] of [['harpy',22,1.42],['scarab',23,1.28],['leviathan',24,2.15]]){
  assert.equal(CARD_NUMBERS[id],n);assert.ok(assets.includes(`../assets/sprites/${id}.webp?inline`));const a=spriteAnchors(id);assert.ok(a);assert.equal(beastScale(id),scale);
  assert.equal(a.weapon[0]-a.body[0],55);assert.equal(a.weapon[1],a.body[1]);
  assert.ok(a.weapon[0]+44<=300&&a.weapon[1]-53>=0&&a.weapon[1]+46<=240);assert.ok(a.front[1]+12<240&&a.back[1]+12<240);
  for(const point of Object.values(a))assert.ok(point[0]>0&&point[0]<300&&point[1]>0&&point[1]<240);
 }
});
}

// V0.2.8: SC 025–027, established size and inline/gear contracts.
{
const {test}=_module0,assert=_module1.default,{readFileSync}=_module8;
const {spriteAnchors}=await import('../src/components/spriteLayout.ts');
const {beastScale}=await import('../src/components/beastScale.ts');
const {CARD_NUMBERS}=await import('../src/game/cardIdentity.ts');
test('SC 025–027 have inline sprites, safe anchors and retained species scale',()=>{
 const assets=readFileSync(new URL('../src/components/spriteAssets.ts',import.meta.url),'utf8');
 for(const [id,n,scale] of [['eclipse',25,1.72],['iron',26,1.90],['aether',27,2.25]]){
  assert.equal(CARD_NUMBERS[id],n);assert.ok(assets.includes(`../assets/sprites/${id}.webp?inline`));const a=spriteAnchors(id);assert.ok(a);assert.equal(beastScale(id),scale);
  assert.equal(a.weapon[0]-a.body[0],55);assert.equal(a.weapon[1],a.body[1]);
  assert.ok(a.weapon[0]+44<=300&&a.weapon[1]-53>=0&&a.weapon[1]+46<=240);assert.ok(a.front[1]+12<240&&a.back[1]+12<240);
  for(const point of Object.values(a))assert.ok(point[0]>0&&point[0]<300&&point[1]>0&&point[1]<240);
 }
});
}

// V0.2.9: artwork only; every recipe maps to a transparent square icon.
{
const {test}=_module0,assert=_module1.default,{readFileSync}=_module8;
const {gearPlacements,GEAR_ART_SIZE}=await import('../src/components/gearLayout.ts');
const {RECIPES}=await import('../src/game/equipment.ts');
const read=name=>readFileSync(new URL('../'+name,import.meta.url),'utf8');
test('All 13 equipment recipes have individual inline transparent 256x256 WebP illustrations',()=>{
 assert.equal(GEAR_ART_SIZE,256);assert.equal(Object.keys(RECIPES).length,13);
 const assets=read('src/components/gearAssets.ts');
 for(const id of Object.keys(RECIPES)){
  const data=readFileSync(new URL(`../src/assets/gear/${id}.webp`,import.meta.url));
  assert.ok(assets.includes(`../assets/gear/${id}.webp?inline`));
  assert.equal(data.toString('ascii',0,4),'RIFF');assert.equal(data.toString('ascii',8,12),'WEBP');assert.equal(data.toString('ascii',12,16),'VP8X');assert.ok(data[20]&0x10);
  assert.deepEqual([data.readUIntLE(24,3)+1,data.readUIntLE(27,3)+1],[GEAR_ART_SIZE,GEAR_ART_SIZE]);
 }
});
test('Every beast and equipment item has compact placement inside the original SVG canvas',()=>{
 for(const beast of Object.keys(_module6.BEASTS))for(const id of Object.keys(RECIPES)){
  const boxes=gearPlacements(beast,id);assert.equal(boxes.length,id==='claws'||id==='fang'?2:1);
  for(const b of boxes){assert.ok(b.size>0&&b.size<=72);assert.ok(b.x>=0&&b.y>=0&&b.x+b.size<=300+1e-9&&b.y+b.size<=240+1e-9);}
 }
 for(const id of Object.keys(RECIPES)){
  assert.ok(gearPlacements('thorn',id)[0].size<gearPlacements('stone',id)[0].size);
  assert.ok(gearPlacements('ray',id)[0].size<gearPlacements('stone',id)[0].size);
 }
});
test('Equipment art is shared by world, battle and inventory UI with legacy fallback',()=>{
 const art=read('src/components/BeastArt.tsx'),icon=read('src/components/GearIcon.tsx');
 assert.match(art,/gearPlacements\(species,id\)/);assert.match(art,/href=\{gearArt\(id\)\}/);assert.match(art,/setFailedGear/);
 for(const slot of ['armor','crystal','accessory','weapon'])assert.ok(art.includes(`illustratedGear(gear.${slot})?gearLayer(gear.${slot})`));
 assert.match(icon,/src=\{gearArt\(id\)\}/);assert.match(icon,/RECIPES\[id\]\.icon/);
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
 const css=readFileSync(new URL('../src/styles/main.scss',import.meta.url),'utf8');
 const lunge=css.match(/@keyframes beast-lunge\{[\s\S]*?\n\}/)?.[0];
 assert.ok(lunge);
 assert.doesNotMatch(lunge,/--recoil|--advance/);
 for(const side of ['ally','enemy'])assert.ok(css.includes(`.fighter.${side}{--melee-travel:var(--${side}-approach,0px);}`));
});
test('Shield and auras share the moving sprite, while hit results stay on the arena layer',()=>{
 const app=readFileSync(new URL('../src/App.tsx',import.meta.url),'utf8');
 const fx=readFileSync(new URL('../src/components/BattleFx.tsx',import.meta.url),'utf8');
 assert.match(app,/<div key=\{`motion:\$\{phaseKey\}`}[^\n]*>\s*\{[^\n]*className="beast-shield"[^\n]*\n\s*<BeastArt[^\n]*\n\s*<StatusAura[^\n]*\n\s*\{phase&&<FighterFx layer="body"[^\n]*\n\s*<\/div>\n\s*\{phase&&<FighterFx key=\{`fx:\$\{phaseKey\}`} layer="arena"/);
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
 assert.equal(lethal.length,1);
 assert.deepEqual(won.log.slice(initial.log.length,-1),lethal[0].log);
 assert.equal(won.log.at(-1),'Противник повержен!');
});
test('New visual layers preserve reduced motion, phase keys and single sprite structure',()=>{
 const read=n=>readFileSync(new URL('../'+n,import.meta.url),'utf8'),fx=read('src/components/BattleFx.tsx'),css=read('src/styles/main.scss'),app=read('src/App.tsx');for(const element of Object.keys(FX_COLORS))assert.ok(fx.includes(`case '${element}'`));assert.match(css,/\.reduce-motion \.fighter-fx \*\{animation:none!important;\}/);assert.match(css,/prefers-reduced-motion:reduce/);assert.match(app,/\?120:phaseMs\(phase\)/);assert.match(fx,/broken&&<svg className="fx-break"/);assert.match(fx,/delta>0&&<span className="fx-heal-ring"/);
});
}

// V0.3.1: status and passive presentation follows state and observer events.
{
const {test}=_module0,assert=_module1.default;
const {describeStatuses,statusAura,describePassives,PASSIVE_GROUP,STATUS_STYLE}=await import('../src/components/battleStatusModel.ts');
const {emptyCombat,combatLabels,PASSIVES}=_module16;
const {createBattle,act,freshTactics,switchBeast}=_module6;
const collect=(b,action)=>{const phases=[];const next=act(b,action,p=>phases.push(p));return {next,phases};};
test('Status chips retain all 14 original labels, values and durations without mutating state',()=>{
 const s={shield:10,burn:2,bleed:1,regen:2,weak:3,vulnerable:2,freeze:1,freezeLock:3,charge:2,count:1,mask:5,ready:true,guarded:true,used:true};const before=structuredClone(s);
 assert.deepEqual(describeStatuses(s).map(x=>x.label),combatLabels(s));assert.equal(describeStatuses(s).length,14);assert.deepEqual(Object.keys(STATUS_STYLE).sort(),Object.keys(s).sort());assert.deepEqual(s,before);assert.deepEqual(describeStatuses(emptyCombat()),[]);assert.deepEqual(describeStatuses(undefined),[]);
});
test('Only actual passive events are displayed; all 27 names and switch messages map to a visual family',()=>{
 assert.deepEqual(Object.keys(PASSIVE_GROUP).sort(),Object.keys(PASSIVES).sort());const logs=Object.values(PASSIVES).map(p=>`Зверь: ${p.name}!`);const out=describePassives(logs);assert.deepEqual(out.map(e=>e.text),logs);assert.ok(out.every(e=>e.group!=='other'));assert.equal(describePassives(['Северное крыло: щит 15.'])[0].group,'guard');assert.equal(describePassives(['Попутный ветер: бесплатная смена.'])[0].group,'switch');assert.equal(describePassives(['Другая запись'])[0].group,'other');assert.deepEqual(describePassives([]),[]);
});
test('Actual start-of-turn damage, healing and freeze are reported even after counters expire',()=>{
 const b=createBattle('stone');b.tactics=freshTactics(b);Object.assign(b.tactics.allies.aqua,{burn:1,bleed:1,regen:1,freeze:1,freezeLock:3});const before=structuredClone(b);const {next,phases}=collect(b,'heavy');const p=phases[0];assert.equal(p.action,'skip');assert.deepEqual(p.turnEffects,['burn','bleed','regen','freeze']);assert.equal(p.allyCombat.freeze,0);assert.equal(p.allyCombat.burn,0);assert.equal(p.allyCombat.regen,0);assert.equal(p.enemyDelta,0);assert.deepEqual(next,act(b,'heavy'));assert.deepEqual(b,before);assert.deepEqual(statusAura(p.allyCombat,p,'ally',p.allyHp).filter(x=>x.tick).map(x=>x.key).sort(),['bleed','burn','freeze','regen']);assert.ok(statusAura(p.enemyCombat,p,'enemy',p.enemyHp).every(x=>!x.tick));
});
test('No healing tick at full HP, no ghost effects at idle or after death, no fabricated tick on switching',()=>{
 const b=createBattle('stone');b.tactics=freshTactics(b);b.tactics.allies.aqua.regen=1;const p=collect(b,'guard').phases[0];assert.deepEqual(p.turnEffects,[]);assert.deepEqual(statusAura(emptyCombat(),undefined,'ally',100),[]);const s={...emptyCombat(),burn:2};assert.equal(statusAura(s,undefined,'ally',100)[0].tick,false);assert.deepEqual(statusAura(s,undefined,'ally',0),[]);
 const sw=createBattle('stone',0,['gale','aqua']);const phases=[];switchBeast(sw,'aqua',p=>phases.push(p));assert.equal(phases[0].action,'switch');assert.ok(!phases[0].turnEffects?.length);assert.equal(describePassives(phases[0].passives)[0].group,'switch');
});
test('Actual enemy ticks belong to enemy only; observer metadata is not serialized',()=>{
 const b=createBattle('stone');b.tactics=freshTactics(b);b.tactics.enemy.burn=1;b.tactics.enemy.freeze=1;b.tactics.enemy.freezeLock=3;const {next,phases}=collect(b,'guard');const p=phases.find(x=>x.side==='enemy');assert.deepEqual(p.turnEffects,['burn','freeze']);assert.ok(statusAura(p.enemyCombat,p,'enemy',p.enemyHp).some(x=>x.tick&&x.key==='freeze'));assert.ok(statusAura(p.allyCombat,p,'ally',p.allyHp).every(x=>!x.tick));const s=_module2.freshSnapshot('clearing');s.battle=next;const raw=_module2.encodeSave(s);assert.ok(!raw.includes('turnEffects'));assert.deepEqual(_module2.decodeSave(raw),s);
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
function setup(id,shield=0,energy=4){const b=createBattle('aether',0,id);b.tactics=freshTactics(b);b.tactics.enemy.shield=shield;b.tactics.enemyEnergy=energy;return b;}
test('Piercing is actual shield bypass, not ordinary shield damage or unshielded damage',()=>{
 for(const id of ['stone','obsidian','tide','quartz','aether','iron','basalt','leviathan']){
  const action=id==='leviathan'?'heavy':'skill';const p=collect(setup(id,500),action).phases[0];assert.ok(p.skillEvents.pierced>0,id);assert.ok(p.skillEvents.pierced<=-p.enemyDelta);assert.ok(p.enemyCombat.shield>0);assert.equal(describeSkillMotion(p,'ally').pierced,0);assert.equal(describeSkillMotion(p,'enemy').pierced,p.skillEvents.pierced);assert.equal(collect(setup(id),action).phases[0].skillEvents.pierced,0);
 }
 assert.equal(collect(setup('aqua',500),'skill').phases[0].skillEvents.pierced,0);const small=createBattle('moss',0,'stone');small.tactics=freshTactics(small);small.tactics.enemy.shield=1;assert.equal(collect(small,'skill').phases[0].skillEvents.pierced,0);
});
test('Energy loss reports actual reduction, including storm passive, never ordinary energy cost',()=>{
 for(const id of ['storm','ray','scarab']){const p=collect(setup(id,0,1),'skill').phases[0];assert.equal(p.skillEvents.drained,1);assert.equal(p.enemyEnergy,0);assert.equal(describeSkillMotion(p,'enemy').drained,1);assert.equal(describeSkillMotion(p,'ally').drained,0);assert.equal(collect(setup(id,0,0),'skill').phases[0].skillEvents.drained,0);}
 const b=setup('storm');b.tactics.allies.storm.count=2;const p=collect(b,'heavy').phases[0];assert.equal(p.skillEvents.drained,1);assert.equal(p.enemyEnergy,3);assert.equal(collect(setup('aqua'),'heavy').phases[0].skillEvents.drained,0);
});
test('Action families and combined support distinguish attack, heavy, guard and frozen skip',()=>{
 for(const [action,family,duration] of [['attack','basic',1480],['skill','skill',1480],['heavy','heavy',1800],['ward','ward',1480],['guard','guard',1000]]){const p=collect(setup('aqua'),action).phases[0];assert.equal(describeSkillMotion(p,'ally').family,family);assert.equal(phaseMs(p),duration);}
 const p=collect(setup('aqua'),'ward').phases[0];assert.ok(p.skillEvents.guarded);assert.ok(describeSkillMotion(p,'ally').hybrid);assert.equal(describeSkillMotion(p,'enemy').hybrid,false);
 const q=collect(setup('sentinel'),'skill').phases[0];assert.ok(describeSkillMotion(q,'ally').hybrid);assert.equal(describeSkillMotion(collect(setup('moss'),'ward').phases[0],'ally').hybrid,false);
 const b=setup('stone',500);b.tactics.allies.stone.freeze=1;const skip=collect(b,'skill').phases[0];assert.equal(skip.action,'skip');assert.deepEqual(skip.skillEvents,{pierced:0,drained:0,guarded:false});assert.equal(describeSkillMotion(skip,'enemy').family,'none');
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
 const world=read('src/components/World.tsx');assert.match(world,/fallback\.forEach\(o=>o\.visible=false\);model\.visible=true/);assert.match(world,/if\(disposed\)return;fallback/);assert.match(world,/attachCharacter\(player,'summoner',\[playerFallback\]\)/);assert.match(world,/const next=movePlayer\(old,dx,dz,dt,/);assert.match(world,/disposed=true;interactionRef.current=null/);
 for(const f of ['src/components/Forge.tsx','src/components/SummonerProfile.tsx','src/App.tsx'])assert.match(read(f),/CHARACTER_ART/);
});
}

// V0.3.5: exterior artwork is independent of navigation and persistence.
{
const {test}=_module0,assert=_module1.default,{readFileSync}=_module8;
const {SCENERY,isExterior,facadeDirection,HOUSE_FOOTPRINT,HOUSE_ROOF_WIDTH,SURFACE_SIZE,SURFACE_KINDS,sceneryRandom}=await import('../src/components/worldScenery.ts');
const world=readFileSync(new URL('../src/components/World.tsx',import.meta.url),'utf8');
test('Exterior scenery profiles cover only the four outdoor zones, with valid fog and unchanged tower isolation',()=>{
 assert.deepEqual(Object.keys(SCENERY),['clearing','forest','city','city2']);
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
 const art=readFileSync(new URL('../src/components/terrainArt.ts',import.meta.url),'utf8');assert.match(art,/canvas\.width=canvas\.height=SURFACE_SIZE/);assert.doesNotMatch(art,/https?:\/\/|fetch\(/);assert.match(world,/shore=mesh\(new THREE\.PlaneGeometry\(90,90\),water,0,-\.48,0\)/);
});
}

// V0.3.6: connected exterior scenery and visual day cycle (no changes to travel or saves).
{
const {test}=_module0,assert=_module1.default;
const {CITY_APPROACH,ROAD_CONTINUATIONS,clearDistantRoad,SCENERY}=await import('../src/components/worldScenery.ts');
const {DAY_LENGTH_MS,hourAt,normalizeHour,nextDayPhase,clockLabel,daylightAt,localLightProfile}=await import('../src/components/worldDaylight.ts');
const {CITY_EXIT,CITY_GATE,FOREST_GATE,FOREST_EXIT,FOREST_CITY_GATE,gateFor,travelDestination,limitFor,freePoint}= _module14;
const world=_module8.readFileSync(new URL('../src/components/World.tsx',import.meta.url),'utf8');
test('Both city bridges connect the existing city platform and the mainland outside playable limits',()=>{
 const a=CITY_APPROACH;assert.ok(a.landFar<a.landEdge&&a.landEdge<a.platformEdge);assert.ok(a.bridgeFar<a.landEdge&&a.bridgeNear>a.platformEdge);assert.ok(a.bridgeWidth>=4.8);assert.ok(a.landWidth>40);
 for(const [zone,dest] of [['city','clearing'],['city2','forest']]){assert.ok(a.bridgeNear < -limitFor(zone));assert.equal(gateFor(CITY_EXIT,zone),dest);assert.ok(freePoint(CITY_EXIT,zone));assert.equal(travelDestination(CITY_EXIT,zone,true)?.zone,dest);assert.ok(freePoint(travelDestination(CITY_EXIT,zone,true).position,dest));}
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
 assert.match(world,/let dayOffset=12/);assert.match(world,/const worldHour=\(now:number\)=>hourAt\(now,dayOffset\)/);assert.match(world,/onClick=\{advanceDay\}/);assert.match(world,/if\(!exterior\|\|now-lastLighting<120\)return/);
});
test('Daylight interpolation is bounded and continuous at midnight; outdoor daytime palette stays unique',()=>{
 for(const profile of Object.values(SCENERY)){
  const day=daylightAt(12,profile.sky),night=daylightAt(0,profile.sky);assert.equal(day.sky,profile.sky);assert.ok(day.hemiIntensity>night.hemiIntensity&&day.sunIntensity>night.sunIntensity&&day.spriteTint>night.spriteTint);assert.ok(night.lampIntensity>day.lampIntensity&&night.windowEmission>day.windowEmission);assert.deepEqual(night,daylightAt(24,profile.sky));
  for(let m=0;m<1440;m++){const d=daylightAt(m/60,profile.sky);assert.ok(Object.values(d).every(Number.isFinite));for(const c of ['sky','hemi','ground','sunColor'])assert.ok(d[c]>=0&&d[c]<=0xffffff);assert.ok(d.hemiIntensity>=.7&&d.sunIntensity>=.3&&d.spriteTint>=.69&&d.spriteTint<=1&&d.sunY>=12);assert.ok(d.lampIntensity>=0&&d.windowEmission>=0);const e=daylightAt((m+1)/60,profile.sky);assert.ok(Math.abs(e.hemiIntensity-d.hemiIntensity)<.05&&Math.abs(e.lampIntensity-d.lampIntensity)<.25);for(const shift of [0,8,16])assert.ok(Math.abs(((e.sky>>shift)&255)-((d.sky>>shift)&255))<5);}
 }
 assert.equal(localLightProfile('standard',1,13).range,15);assert.equal(localLightProfile('low',1,13).range,12);assert.match(world,/localLights=exterior\?lightSources.map/);assert.match(world,/updateDaylight\(now\);updateWeatherArt\(now\);renderer.render/);assert.match(world,/for\(const m of actorMaterials\)m.color.setRGB/);
});
}

// V0.3.7: fixed exterior lighting and purely visual weather.
{
const {test}=_module0,assert=_module1.default;
const {localLightProfile,daylightAt}=await import('../src/components/worldDaylight.ts');
const {weatherAt,nextWeatherOffset,WEATHER_KINDS,WEATHER_PHASE_MS,WEATHER_BLEND_MS,weatherLighting,rainCount,rainDrop,waterOffset}=await import('../src/components/worldWeather.ts');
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
 assert.match(world,/let weatherOffset=0/);assert.match(world,/onClick=\{advanceWeather\}/);
});
test('Weather combines with all four daylight palettes and never inverts fog distances',()=>{
 for(const p of Object.values(SCENERY))for(let t=0;t<WEATHER_PHASE_MS*4;t+=1000){const weather=weatherAt(t),w=weatherLighting(weather,p.fogNear,p.fogFar);assert.ok(Object.values(w).every(Number.isFinite));assert.ok(w.fogNear>0&&w.fogFar>w.fogNear&&w.fogFar<=p.fogFar);assert.ok(w.sunScale>0&&w.sunScale<=1&&w.hemiScale>0&&w.hemiScale<=1&&w.spriteScale>=.88&&w.spriteScale<=1);}
 const clear=weatherLighting(weatherAt(0),30,78),rain=weatherLighting(weatherAt(180000),30,78),fog=weatherLighting(weatherAt(270000),30,78);assert.equal(clear.sunScale,1);assert.equal(clear.fogFar,78);assert.ok(rain.sunScale<clear.sunScale&&rain.waterRoughness>clear.waterRoughness);assert.ok(fog.fogFar<rain.fogFar);
 assert.match(world,/if\(!exterior\|\|now-lastLighting<120\)return/);assert.match(world,/scene.fog.near=w.fogNear;scene.fog.far=w.fogFar/);
});
test('Rain and water motion respect quality and reduced motion; particles stay bounded and overlay is cleaned up',()=>{
 assert.equal(rainCount('standard',1),160);assert.equal(rainCount('low',1),65);assert.equal(rainCount('low',0),0);
 for(let i=0;i<160;i++)for(const t of [0,1234,360000,-100,NaN]){const p=rainDrop(i,t);assert.ok(p.x>=0&&p.x<1&&p.y>=0&&p.y<1&&p.length>=14&&p.length<=26);assert.deepEqual(rainDrop(i,t,true),rainDrop(i,0,true));}
 assert.notDeepEqual(rainDrop(12,0),rainDrop(12,1000));assert.notDeepEqual(waterOffset(0),waterOffset(1000));assert.deepEqual(waterOffset(2000,true),waterOffset(0,true));
 assert.match(world,/rainCanvas=exterior\?document.createElement\('canvas'\):null/);assert.match(world,/rainCanvas\?\.remove\(\)/);assert.match(world,/motionRef.current==='reduced'\|\|reduceMedia.matches/);assert.match(world,/water.map\?\.offset.set\(offset.x,offset.y\)/);
 const css=_module8.readFileSync(new URL('../src/styles/main.scss',import.meta.url),'utf8');assert.match(css,/canvas.world-rain\{[^}]*pointer-events:none/);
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
   const high=groundDetails(zone,'standard'),low=groundDetails(zone,'low');assert.equal(high.length,700);assert.equal(low.length,270);assert.deepEqual(high,groundDetails(zone,'standard'));assert.deepEqual(low,high.slice(0,270));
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
  const read=f=>_module8.readFileSync(new URL('../'+f,import.meta.url),'utf8');const app=read('src/App.tsx'),world=read('src/components/World.tsx'),engine=read('src/audio/audioEngine.ts');assert.match(app,/addEventListener\('pointerdown',unlock\)/);assert.match(app,/removeEventListener\('pointerdown',unlock\)/);assert.match(app,/engine.dispose\(\)/);assert.match(app,/setWorldActive\(!battle\)/);assert.match(app,/rewardCard&&!prev.card/);assert.match(world,/distance:Math.hypot\(next.x-old.x,next.z-old.z\)/);assert.match(world,/rain:exterior\?weather.rain:0/);assert.match(engine,/if\(this.voices.size>=24\)return/);assert.match(engine,/if\(c&&c.state!=='closed'\)void c.close/);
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
  try{const e=new GameAudio();assert.equal(created,0);e.setSettings({...DEFAULT_AUDIO,enabled:false});await e.unlock();assert.equal(created,0);e.setSettings(DEFAULT_AUDIO);await e.unlock();assert.equal(created,1);assert.equal(e.available,true);await e.unlock();assert.equal(created,1);assert.equal(Object.keys(e.loops).length,5);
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
  const app=_module8.readFileSync(new URL('../src/App.tsx',import.meta.url),'utf8');assert.match(app,/phaseKey===lastSoundPhase.current/);assert.match(app,/combatPhase\(phase,duration\)/);assert.match(app,/battleOutcome\(wasActiveBattle.current,battle\?\.status,animating\)/);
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
 test('Actual battle phase audio plans are bounded and do not mutate any of 3510 resolved actions',()=>{
  let actions=0,phases=0;
  for(const ally of Object.keys(BEASTS))for(const enemy of Object.keys(ENEMIES))for(const action of ['attack','guard','skill','heavy','ward']){
   const battle=createBattle(enemy,0,ally),observed=[];const before=structuredClone(battle);const next=act(battle,action,p=>observed.push(p));assert.deepEqual(next,act(battle,action));
   for(const p of observed){const snapshot=structuredClone(p);assert.ok(combatSoundPlan(p).length>0);for(const ms of [120,phaseMs(p)]){const voices=combatVoices(p,ms);assert.ok(voices.length<=24);assert.ok(voices.every(v=>v.delay+v.duration+.01<=ms/1000+1e-9));}assert.deepEqual(p,snapshot);phases++;}
   assert.deepEqual(battle,before);actions++;
  }
  assert.equal(actions,3510);assert.ok(phases>3510);
 });
}

// V0.4.3: original music, local WAV resources, independent bus and safe transitions.
{
 const {test}=_module0,assert=_module1.default;
 const {MUSIC_SCORES,MUSIC_RATE,themeFor,themeSeconds,renderMusic}=await import('../src/audio/musicScore.ts');
 const {MUSIC_URLS,MusicPlayer}=await import('../src/audio/musicPlayer.ts');
 const {GameAudio}=await import('../src/audio/audioEngine.ts');
 const {DEFAULT_AUDIO}=await import('../src/audio/audioModel.ts');
 test('Music selects all four exterior zones, ten tower floors, duel and actual Aether boss',()=>{
  for(const [zone,theme] of [['city','harbor'],['city2','moonshore'],['clearing','clearing'],['forest','forest']])assert.equal(themeFor({zone}),theme);
  for(let i=1;i<=10;i++){const zone=i===1?'tower':`tower${i}`;assert.equal(themeFor({zone}),'tower');assert.equal(themeFor({zone,enemyId:'iron'}),'duel');}
  assert.equal(themeFor({zone:'tower10',enemyId:'aether'}),'guardian');assert.equal(themeFor({zone:'tower10',enemyId:'aether',finished:true}),'guardian');
  assert.equal(new Set(Object.values(MUSIC_SCORES).map(s=>JSON.stringify(s.melody))).size,7);
 });
 test('Seven original WAV resources match scores within one PCM step, are finite, non-silent and have headroom and continuous loop seam',()=>{
  for(const theme of Object.keys(MUSIC_SCORES)){
   const wav=_module8.readFileSync(new URL(MUSIC_URLS[theme]));const samples=renderMusic(theme);assert.equal(wav.toString('ascii',0,4),'RIFF');assert.equal(wav.toString('ascii',8,12),'WAVE');assert.equal(wav.readUInt16LE(20),1);assert.equal(wav.readUInt16LE(22),1);assert.equal(wav.readUInt32LE(24),MUSIC_RATE);assert.equal(wav.readUInt16LE(34),16);assert.equal(wav.length,44+samples.length*2);assert.ok(Math.abs(samples.length/MUSIC_RATE-themeSeconds(theme))<1/MUSIC_RATE);
   let peak=0,sum=0;for(let i=0;i<samples.length;i++){const x=samples[i];assert.ok(Number.isFinite(x));assert.ok(Math.abs(wav.readInt16LE(44+i*2)-Math.round(x*32767))<=1);peak=Math.max(peak,Math.abs(x));sum+=x*x;}
   assert.ok(peak>.1&&peak<=.47);assert.ok(Math.sqrt(sum/samples.length)>.03);assert.ok(Math.abs(samples[0]-samples.at(-1))<.035);
  }
 });
 class Param{value=0;cancelScheduledValues(){}setTargetAtTime(v){this.value=v;}setValueAtTime(v){this.value=v;}exponentialRampToValueAtTime(v){this.value=v;}}
 class Node{gain=new Param();frequency=new Param();Q=new Param();starts=0;stops=[];disconnected=false;connect(){}disconnect(){this.disconnected=true;}start(){this.starts++;}stop(t){this.stops.push(t);}}
 class Context{state='suspended';currentTime=3;sampleRate=8000;destination=new Node();sources=[];createGain(){return new Node();}createBiquadFilter(){return new Node();}createOscillator(){return new Node();}createBufferSource(){const n=new Node();this.sources.push(n);return n;}createBuffer(_,n){const a=new Float32Array(n);return {getChannelData:()=>a};}async resume(){this.state='running';}async close(){this.state='closed';}async decodeAudioData(){return {duration:20};}}
 const flush=()=>new Promise(resolve=>setImmediate(resolve));
 test('Music loads asynchronously, crossfades, does not restart on the same theme, and bounds overlapping sources',async()=>{
  const original=globalThis.fetch;let loads=0;globalThis.fetch=async()=>{loads++;return {ok:true,arrayBuffer:async()=>new ArrayBuffer(1)};};
  try{const c=new Context(),p=new MusicPlayer(c,c.destination);p.sync('harbor',.45,true);await flush();const first=p.current;assert.equal(first.theme,'harbor');assert.equal(p.bus.gain.value,.45);p.sync('harbor',.2,true);assert.equal(p.current,first);assert.equal(p.bus.gain.value,.2);assert.equal(loads,1);
   p.sync('duel',.45,true);await flush();assert.equal(p.fading,first);assert.equal(first.gain.gain.value,0);assert.equal(first.source.stops[0],4.2);assert.equal(p.current.theme,'duel');const second=p.current;
   p.sync('guardian',.45,true);await flush();assert.equal(first.source.disconnected,true);assert.equal(p.fading,second);assert.equal(p.current.theme,'guardian');
   p.sync('harbor',.45,true);assert.equal(loads,3);assert.equal(p.current.theme,'harbor');assert.equal(second.source.disconnected,true);p.dispose();assert.equal(p.current,null);assert.equal(p.fading,null);assert.equal(p.cache.size,0);assert.equal(p.bus.disconnected,true);
  }finally{globalThis.fetch=original;}
 });
 test('Delayed music cannot start after a newer scene, mute, or disposal; loading failure leaves no wrong track',async()=>{
  const original=globalThis.fetch;const pending=new Map();globalThis.fetch=url=>new Promise(resolve=>pending.set(url,resolve));const ok={ok:true,arrayBuffer:async()=>new ArrayBuffer(1)};
  try{const c=new Context(),p=new MusicPlayer(c,c.destination);p.sync('forest',.4,true);p.sync('guardian',.4,true);pending.get(MUSIC_URLS.guardian)(ok);await flush();assert.equal(p.current.theme,'guardian');pending.get(MUSIC_URLS.forest)(ok);await flush();assert.equal(p.current.theme,'guardian');
   p.sync('tower',.4,true);p.sync('tower',0,true);pending.get(MUSIC_URLS.tower)(ok);await flush();assert.equal(p.current,null);p.sync('tower',.4,true);assert.equal(p.current.theme,'tower');
   p.sync('moonshore',.4,true);pending.get(MUSIC_URLS.moonshore)({ok:false});await flush();assert.equal(p.current,null);assert.equal(p.requested,null);
   p.sync('clearing',.4,true);p.dispose();pending.get(MUSIC_URLS.clearing)(ok);await flush();assert.equal(p.current,null);assert.equal(p.cache.size,0);
  }finally{globalThis.fetch=original;}
 });
 test('GameAudio music honors gesture, independent music volume, result ducking, mute, tab visibility and restoration (mock)',async()=>{
  const saved=globalThis.AudioContext,original=globalThis.fetch;globalThis.AudioContext=Context;globalThis.fetch=async()=>({ok:true,arrayBuffer:async()=>new ArrayBuffer(1)});
  try{const a=new GameAudio();a.setMusicScene({zone:'city'});assert.equal(a.music,null);await a.unlock();await flush();assert.equal(a.music.current.theme,'harbor');assert.equal(a.music.bus.gain.value,DEFAULT_AUDIO.music);const current=a.music.current;
   a.setSettings({...DEFAULT_AUDIO,music:.2,ambient:0,effects:0});assert.equal(a.music.current,current);assert.equal(a.music.bus.gain.value,.2);assert.equal(a.effects.gain.value,0);assert.equal(a.ambience.gain.value,0);
   a.setWorldActive(false);a.setMusicScene({zone:'tower10',enemyId:'aether'});await flush();assert.equal(a.music.current.theme,'guardian');const boss=a.music.current;a.setMusicScene({zone:'tower10',enemyId:'aether',finished:true});assert.equal(a.music.current,boss);assert.ok(Math.abs(a.music.bus.gain.value-.07)<1e-9);
   a.setHidden(true);assert.equal(a.music.current,null);a.setMusicScene({zone:'forest'});assert.equal(a.music.current,null);a.setHidden(false);await flush();assert.equal(a.music.current.theme,'forest');a.setSettings({...DEFAULT_AUDIO,music:0});assert.equal(a.music.current,null);a.setSettings(DEFAULT_AUDIO);assert.equal(a.music.current.theme,'forest');a.setSettings({...DEFAULT_AUDIO,enabled:false});assert.equal(a.music.current,null);a.setSettings(DEFAULT_AUDIO);assert.equal(a.music.current.theme,'forest');a.dispose();assert.equal(a.music,null);assert.equal(a.available,false);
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
  for(const [start,end] of [['const smith=new THREE.Group()','const smithMarker='],["if(n.id==='smith'){",'if(moon){const basin='],['const {g:playerFallback,legs}=character()','function sprite('],['const creatures=encountersFor(zone)','const liveCreatures='],['const petGroup=new THREE.Group()','let lastPet=']]){
   const a=world.indexOf(start),b=world.indexOf(end,a+start.length);assert.ok(a>=0&&b>a,start);assert.doesNotMatch(world.slice(a,b),/\bring\s*\(|RingGeometry/,start);
  }
  assert.doesNotMatch(world,/\b(?:targetRef|targetBeast|playerRing)\b|c\.marker/);
  assert.doesNotMatch(app,/\btargetBeast=/);
  assert.match(world,/group\.add\(gem,nameplate\(/);assert.match(world,/petGroup\.add\(pet,petLabel\)/);
 });
 test('Non-actor markers and keyboard interaction remain available',()=>{
  assert.match(world,/const marker=ring\(\.82,color\);group\.add\(marker\)/);
  assert.match(world,/ring\(\.95,0x83deed\)/);
  assert.match(world,/const exitRing=ring\(1\.15,/);
  assert.match(world,/interactionRef\.current=\(\)=>\{if\(!pauseRef\.current\)callbacks\.current\.onInteract\(liveCreatures\(\)\)/);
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
 test('Minimap covers all 14 zones, uses real obstacles and marks each actual gate',()=>{
  for(const zone of ['clearing','forest','city','city2',...TOWER_ZONES]){
   const m=mapLayout(zone);assert.equal(m.limit,limitFor(zone));assert.deepEqual(m.obstacles,obstaclesFor(zone));assert.deepEqual(m.npcs,isCity(zone)?cityNpcs(zone):[]);
   assert.equal(new Set(m.gates.map(g=>g.id)).size,m.gates.length);
   for(const g of m.gates){assert.ok(Math.abs(g.x)<=m.limit&&Math.abs(g.z)<=m.limit);assert.ok(gateFor(g,zone),`${zone}:${g.id}`);assert.ok(g.label.length>0);}
   assert.equal(m.gates.length,zone==='clearing'?3:zone==='forest'?2:isCity(zone)||zone==='tower10'?1:2);
  }
  assert.equal(mapGates('tower10').some(g=>g.id==='ascent'),false);
 });
 test('Nature minimap draws all shared road corridors with the correct widths and centreline',()=>{
  for(const zone of ['clearing','forest']){
   const roads=mapLayout(zone).roads;assert.equal(roads.length,NATURE_ROADS[zone].length);
   roads.forEach((r,i)=>{const original=NATURE_ROADS[zone][i];assert.equal(r.width,original.width);assert.ok(r.points.length>2);for(const p of r.points)assert.ok(roadCoverage(p.x,p.z,original)>.5);});
  }
  for(const zone of ['city','city2',...TOWER_ZONES])assert.deepEqual(mapLayout(zone).roads,[]);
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
 test('All actor labels use screen-space decluttering and replaced companion labels are unregistered',()=>{
  const world=_module8.readFileSync(new URL('../src/components/World.tsx',import.meta.url),'utf8');
  assert.match(world,/nameplate\(n.name,n.role,[^\n]+`npc:\$\{n.id\}`/);
  assert.match(world,/nameplate\(e.name,[^\n]+`beast:\$\{e.id\}`/);
  assert.match(world,/initialPetLayout.labelY,'companion'/);assert.match(world,/actorLabels.delete\(petLabel\)/);
  assert.match(world,/if\(!plate.parent\?\.visible\)/);assert.match(world,/labelPoint.project\(camera\)/);assert.match(world,/updateActorLabels\(next\);updateDaylight\(now\)/);
 });
 test('Location guide collapses independently in every zone without pausing or changing interaction',()=>{
  const app=_module8.readFileSync(new URL('../src/App.tsx',import.meta.url),'utf8');
  const styles=_module8.readFileSync(new URL('../src/styles/main.scss',import.meta.url),'utf8');
  assert.equal((app.match(/hidden=\{guideCollapsed\}/g)||[]).length,4);
  assert.equal((app.match(/onClick=\{\(\)=>setGuideCollapsed\(v=>!v\)\}/g)||[]).length,4);
  assert.match(app,/className="primary engage" disabled=\{paused\|\|\(target.kind==='gate'&&!target.enabled\)\}/);
  assert.match(app,/className="interaction-hint"><kbd>E<\/kbd>/);
  assert.match(styles,/\.quest\[data-collapsed='true'\]/);
  assert.doesNotMatch(app,/const paused=[^;]*guideCollapsed/);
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
 else _module1.default.ok(read('README.md').includes(`V${pkg.version}`));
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
 assert.equal(beasts.length,27);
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
 assert.deepEqual(motifs,['claw','fang','hammer','sword']);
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
test('V0.5.0 recipe filters exactly match real crafting constraints',()=>{const ids=Object.keys(RECIPES),ready=filterRecipes(ids,bag,'','ready','default'),missing=filterRecipes(ids,bag,'','missing','default');assert.deepEqual(ready,ids.filter(id=>canCraft(bag,id)));assert.equal(ready.length+missing.length+bag.crafted.length,ids.length);assert.deepEqual(filterRecipes(ids,bag,'когти','crafted','name'),['claws']);assert.equal(recipeAvailability(bag,'claws'),'Изготовлено');assert.deepEqual(filterRecipes(ids,bag,'молот','all','power'),['hammer']);});
test('V0.5.0 material usage distinguishes outstanding recipes and upgrade costs',()=>{assert.ok(materialUses('wood',bag).includes('armor'));assert.ok(!materialUses('wood',bag).includes('claws'));assert.ok(materialUses('silver',bag).includes('claws'));assert.ok(!materialUses('silver',{...bag,gearUpgrades:{claws:2}}).includes('claws'));});
test('V0.5.0 arena art is local and removed foreign resource is not referenced',()=>{const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');const css=read('src/styles/main.scss');assert.ok(!css.includes('arena-moonlit'));assert.ok(!existsSync(new URL('../src/assets/arena-moonlit.webp',import.meta.url)));for(const name of ['arena-forest-glade.svg','arena-seal-hall.svg']){assert.ok(css.includes(`../assets/${name}`));assert.match(read('src/assets/'+name),/viewBox="0 0 1600 800"/);}});
test('V0.5.0 tower decor uses existing obstacles and no character rings',()=>{const src=readFileSync(new URL('../src/components/World.tsx',import.meta.url),'utf8');assert.ok(src.includes('for(const o of obstaclesFor(zone))'));assert.ok(src.includes("map:surface('paving',1)"));assert.ok(src.includes("map:surface('masonry',1,2)"));for(let n=1;n<=10;n++){const zone=n===1?'tower':`tower${n}`;assert.ok(_module14.obstaclesFor(zone).length>0);assert.equal(_module14.floorNumber(zone),n);}});
test('V0.5.0 inventory and forge retain actual operations and expose filtering',()=>{const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');const app=read('src/App.tsx'),forge=read('src/components/Forge.tsx');for(const marker of ['filterInventory(inventoryEntries','onClick={drink}','materialUses(id,bag)'])assert.ok(app.includes(marker));for(const marker of ['filterRecipes(gearByCategory','onCraft(key)','onUpgrade(key)','onEquip(id,key)','onUnequip(id,slot)','recipe-comparison'])assert.ok(forge.includes(marker));});
}

// V0.5.1 — individual skill emblems and a two-column arena.
import {ART_PATHS,BEAST_SKILL_ART,skillArtwork} from '../src/components/skillArtwork.ts';
{
 const {readFileSync}=_module8;
 const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
 test('V0.5.1 all 81 innate and 27 passive skills have authored artwork',()=>{
  assert.deepEqual(Object.keys(BEAST_SKILL_ART).sort(),Object.keys(BEASTS).sort());
  const signatures=new Set();
  for(const id of Object.keys(BEASTS))for(const action of [...ACTIVE_SKILLS,'passive']){
   const spec=skillArtwork(id,action);assert.ok(spec.art&&ART_PATHS[spec.art].length>15,`${id}/${action}`);
   signatures.add(JSON.stringify(spec));
  }
  assert.equal(signatures.size,108);
 });
 test('V0.5.1 quartz skills have different central silhouettes and truthful secondary marks',()=>{
  const variants=ACTIVE_SKILLS.map(a=>skillArtwork('quartz',a));
  assert.deepEqual(variants.map(v=>v.art),['ram','crack','plate']);
  assert.deepEqual(variants.map(v=>v.mark),['pierce','vulnerable','guard']);
  assert.equal(skillArtwork('aqua','heavy').mark,'heal');assert.equal(skillArtwork('glacier','heavy').mark,'freeze');assert.equal(skillArtwork('storm','skill').mark,'drain');
 });
 test('V0.5.1 effect marks reflect data rather than inferred visuals',()=>{
  for(const id of Object.keys(BEASTS))for(const action of ACTIVE_SKILLS){
   const move=artMoves[id][action];
   const expected=move.pierce?'pierce':move.drain?'drain':move.effect==='regen'?'heal':move.effect??(move.heal?'heal':move.shield||move.guard?'guard':action==='heavy'?'power':'strike');
   assert.equal(skillArtwork(id,action).mark,expected,`${id}/${action}`);
  }
 });
 test('V0.5.1 shared icon art is used by battle, collection, bestiary and forge',()=>{
  const icon=read('src/components/SkillIcon.tsx');assert.match(icon,/skillArtwork\(beastId,action,weapon\)/);assert.match(icon,/viewBox="0 0 40 40"/);
  for(const file of ['src/App.tsx','src/components/BeastCard.tsx','src/components/Bestiary.tsx','src/components/Forge.tsx'])assert.match(read(file),/<SkillIcon\b/);
  assert.equal(skillArtwork('unknown','skill').art,undefined);assert.equal(skillArtwork('quartz','weapon','runeblade').motif,'sword');
 });
 test('V0.5.1 VS removed, responsive arena two columns and battle HUD operations retained',()=>{
  const app=read('src/App.tsx'),css=read('src/styles/main.scss'),refresh=read('src/styles/ui-refresh.scss');
  assert.doesNotMatch(app,/className="versus"|>VS</);assert.doesNotMatch(css+refresh,/\.versus\b/);
  assert.match(css,/\.battle-screen \.arena\{grid-template-columns:repeat\(2,minmax\(0,1fr\)\)/);
  assert.match(app,/className="reserve-identity"/);assert.match(app,/onClick=\{\(\)=>playAction\(\{switchTo:f\.id\}\)\}/);
  assert.match(app,/role="log" aria-live="polite"/);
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
  assert.ok(atlasEdgesMatchWorld());assert.equal(ATLAS_EDGES.length,4);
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
