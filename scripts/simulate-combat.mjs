import {weaponSkill} from '../src/game/equipment.ts';
import { BEASTS, ENEMIES, createDuoBattle, withTowerTrial, legalDuoAction, resolveDuoRound, actionCost, beastMoves, combatDamage } from '../src/game/battle.ts';
import { TOWER_TRIALS } from '../src/game/towerTrials.ts';
import { selectReaction } from '../src/game/combatCombos.ts';
import { combatRole } from '../src/game/combatRoles.ts';
const ids=Object.keys(BEASTS);
const encounters=[...Object.values(ENEMIES).map(e=>({id:e.id,level:e.level,trial:null})),...TOWER_TRIALS.map(t=>({id:t.enemy,level:t.level,trial:t}))];
const progress={xp:0,defeated:[],cards:ids,beastXp:Object.fromEntries(ids.map(id=>[id,(BEASTS[id].level-1)*40]))};
export function choose(b,f,policy){
 const legal=['attack','skill','heavy','ward','weapon'].filter(a=>legalDuoAction(b,f.id,a));
 if(policy==='basic')return 'attack';
 if(policy==='heavy')return ['heavy','skill','attack'].find(a=>legal.includes(a));
 const own=b.tactics?.allies[f.id]??{},target=b.tactics?.enemy??{};
 const scores=legal.map(a=>{const m=a==='attack'?null:a==='weapon'?weaponSkill(f.beast.gear):beastMoves(f.beast)[a];let score=m?m.power?combatDamage(f.beast,b.enemy,m.power,a!=='weapon'):0:combatDamage(f.beast,b.enemy);
 if(a==='attack')score+=f.energy<4?f.beast.attack*.24:0;
 else score-=actionCost(f.beast,a)*f.beast.attack*.10;
 if(m?.heal)score+=Math.min(f.beast.hp-f.hp,f.beast.hp*m.heal)*.85;
 if(m?.shield&&!own.shield)score+=Math.min(f.beast.hp*m.shield,b.enemy.attack)*.65;
 if(m?.effect&&m.effect!=='regen'&&!target[m.effect])score+=f.beast.attack*.20;
 if(m?.cleanse&&['bleed','burn','weak','vulnerable','slow','chill','darkMark','thornMark','wet'].some(k=>own[k]))score+=f.beast.attack*.40;
 if(m?.mark&&!target[m.mark])score+=f.beast.attack*.12;
 if(selectReaction(m?.reaction,target))score+=f.beast.attack*.35;
 if(score>=b.enemyHp&&m?.power)score+=f.beast.attack*.5;
 return {a,score};});return scores.sort((a,b)=>b.score-a.score)[0].a;
}
function run(b,policy){let turns=0,actions=0,basic=0,shield=0,slots=0,combo=0;while(b.status==='active'&&turns<100){const p={};for(const f of b.team.filter(x=>x.hp>0)){p[f.id]=choose(b,f,policy);slots++;if(b.tactics?.allies[f.id]?.shield)shield++;}const next=resolveDuoRound(b,p,phase=>{if(phase.side==='ally'&&phase.action!=='skip'){actions++;if(phase.action==='attack')basic++;if(phase.skillEvents?.reaction)combo++;}});if(next===b)throw Error('invalid plan');b=next;turns++;}return {status:b.status,turns,actions,basic,shield,slots,combo,remaining:b.team.reduce((n,f)=>n+f.hp,0)/b.team.reduce((n,f)=>n+f.beast.hp,0)};}
export function simulate(transform=b=>b){const results=[];for(const e of encounters){const candidates=ids.filter(id=>BEASTS[id].level<=e.level).sort((a,b)=>BEASTS[b].level-BEASTS[a].level).slice(0,8);for(let i=0;i<candidates.length;i++)for(let j=i+1;j<candidates.length;j++){const pair=[candidates[i],candidates[j]];for(const policy of ['basic','heavy','tactical']){let b=createDuoBattle(e.id,progress,pair);if(e.trial)b=withTowerTrial(b,e.trial);b=transform(b);results.push({encounter:e.trial?.id??e.id,level:e.level,boss:!!e.trial&&['thornwarden','echo-cordis','echo-noctyl'].includes(e.trial.id)||e.id==='aether',pair,roles:pair.map(id=>combatRole(BEASTS[id])),policy,...run(b,policy)});}}}return results;}
export function summarize(rows){if(!rows.length)return {n:0};const sum=k=>rows.reduce((n,r)=>n+r[k],0),win=rows.filter(r=>r.status==='victory'),turns=rows.map(r=>r.turns).sort((a,b)=>a-b);return {n:rows.length,wins:win.length,defeats:rows.filter(r=>r.status==='defeat').length,unfinished:rows.filter(r=>r.status==='active').length,winPct:+(100*win.length/rows.length).toFixed(1),medianRounds:turns[Math.floor(turns.length/2)],p90Rounds:turns[Math.floor(turns.length*.9)],basicPct:+(100*sum('basic')/Math.max(1,sum('actions'))).toFixed(1),shieldPct:+(100*sum('shield')/Math.max(1,sum('slots'))).toFixed(1),reactions:sum('combo'),meanRemainingPct:+(100*sum('remaining')/rows.length).toFixed(1)};}
export function breakdown(rows){return Object.fromEntries(['basic','heavy','tactical'].flatMap(p=>['normal','boss'].map(g=>[p+'_'+g,summarize(rows.filter(r=>r.policy===p&&r.boss===(g==='boss')))])));}

// Run directly with Node 22. Both samples have the exact same starting states and policies.
import { pathToFileURL } from 'node:url';
import { balanceDuoEncounter } from '../src/game/encounterBalance.ts';
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 const before=simulate(),after=simulate(balanceDuoEncounter);
 const byEncounter=rows=>Object.fromEntries([...new Set(rows.map(r=>r.encounter))].map(id=>[id,breakdown(rows.filter(r=>r.encounter===id))]));
 const byRole=rows=>Object.fromEntries([...new Set(rows.flatMap(r=>r.roles))].map(role=>[role,summarize(rows.filter(r=>r.policy==='tactical'&&r.roles.includes(role)))]));
 // Empty groups are omitted in the encounter table rather than treated as zero-win groups.
 const clean=groups=>Object.fromEntries(Object.entries(groups).map(([k,v])=>[k,Object.fromEntries(Object.entries(v).filter(([,s])=>s.n>0))]));
 console.log(JSON.stringify({method:{policies:['basic','heavy','tactical'],gear:false,health:'full',progress:'native encounter-level XP seed',pairs:'up to eight highest native levels not exceeding encounter level, all distinct unordered pairs',maxRounds:100,shieldMetric:'at start of planned action slots',timing:'rounds only'},before:breakdown(before),after:breakdown(after),rolesBefore:byRole(before),rolesAfter:byRole(after),encountersBefore:clean(byEncounter(before)),encountersAfter:clean(byEncounter(after))},null,2));
}
