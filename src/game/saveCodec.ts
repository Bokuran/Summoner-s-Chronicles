import { validSkillMastery } from './skillMastery.ts';
import { validBeastTalents } from './beastTalents.ts';
import { duoEnemyStats } from './encounterBalance.ts';
import { validBossState } from './bossMechanics.ts';
import { validSummoner, summonerBonus } from './summoner.ts';
import { ECHO_PUZZLES, REGIONS, WAYPOINTS, EXPLORATION_LOOT, regionFor, treasureMaterials, type Exploration } from './exploration.ts';
import { towerTrial } from './towerTrials.ts';
import { HUNT_LIMIT, LOOT_RULES, huntMaterials } from './loot.ts';
import type { RespawnKey, Respawns } from './hunting.ts';
import { validStoryStep } from './story.ts';
import { validCombat, type Tactics } from './tactics.ts';
import { QUEST_IDS, QUESTS, questProgress, requiredContracts, type QuestId } from './quests.ts';
import { goldBalance, potionCount, POTION_HERBS, ALL_MARKET_ITEMS, MARKET_MATERIALS, type Economy, type TradeId } from './economy.ts';
import { BEASTS, ENEMIES, XP_REWARDS, createBattle, withTowerTrial, scaledBeast, MAX_ENERGY, SKILL_COOLDOWN, COOLDOWN_SKILLS, hasWeaponSkill, skillRule, innateCooldown, type ExtraSkill, type Battle, type BeastId, type EnemyId, type Health, type Progress } from './battle.ts';
import { ITEMS, ALL_RESOURCES, RESOURCE_HARVEST_LIMIT, type Bag, type ItemId, type Resource } from './inventory.ts';
import { RECIPES, gearRecipe, gearBaseId, validGearId, SLOT_NAMES, gearUpgradeCost, MAX_GEAR_UPGRADE, type GearId, type Slot, type Loadout } from './equipment.ts';
import { START, TOWER_START, TOWER2_START, CITY_START, CITY2_START, VALLEY_START, FOREST_START, freePoint, towerUnlocked, secondFloorUnlocked, thirdFloorUnlocked, fourthFloorUnlocked, fifthFloorUnlocked, sixthFloorUnlocked, seventhFloorUnlocked, eighthFloorUnlocked, ninthFloorUnlocked, tenthFloorUnlocked, isTower, encountersFor, type Point, type Zone } from './world.ts';
import { ECHO_TRIALS, NOCTYL_TRIAL_ID, canVisitEcho, echoProgress, isEchoTower } from './echoTower.ts';
import { SAVE_SCHEMA } from './saveKeys.ts';
import type { Snapshot } from './save.ts';
const obj = (x: unknown): x is Record<string, unknown> => typeof x === 'object' && x !== null && !Array.isArray(x);
const own = (x: object, k: unknown): k is string => typeof k === 'string' && Object.prototype.hasOwnProperty.call(x, k);
const int = (x: unknown, min: number, max: number): x is number => typeof x === 'number' && Number.isSafeInteger(x) && x >= min && x <= max;
const finite = (x: unknown): x is number => typeof x === 'number' && Number.isFinite(x);
const list = (x: unknown, allowed: readonly string[]): x is string[] => Array.isArray(x) && x.every(v => typeof v === 'string' && allowed.includes(v)) && new Set(x).size === x.length;
function assert(value: unknown): asserts value {
    if (!value)
        throw new Error('Invalid save');
}
// The V0.6.6 roster used these slots. Saves may still carry a battle or a respawn for them.
const retiredEchoEncounters: Readonly<Partial<Record<Zone, EnemyId>>> = { echo1: 'spark', echo2: 'stone', echo4: 'gale', echo10: 'faultmole' };
const isRetiredEchoEncounter = (zone: string, id: unknown) => isEchoTower(zone) && retiredEchoEncounters[zone] === id;
const beastIds = Object.keys(BEASTS), enemyIds = Object.keys(ENEMIES), gearIds = Object.keys(RECIPES);
export function encodeSave(s: Snapshot): string { return JSON.stringify({ schema: SAVE_SCHEMA, combatRules: 210, developmentRules: 1, skillMasteryRules: 1, equipmentRules: 2, ...s }); }
export function decodeSave(raw: string): Snapshot {
    const s: unknown = JSON.parse(raw);
    assert(obj(s) && (s.schema === 1 || s.schema === 2 || s.schema === 3 || s.schema === 4 || s.schema === 5 || (s.schema === 6 || (s.schema === 7 || (s.schema === 8 || (s.schema === 9 || s.schema === 10 || (s.schema === 11 || (s.schema === 12 || (s.schema === 13 || s.schema === 14 || s.schema === 15 || s.schema === 16 || s.schema === 17 || s.schema === 18 || s.schema === 19 || s.schema === SAVE_SCHEMA)))))))));
    const sourceSchema = s.schema;
    if (s.schema === 14 || s.schema === 15 || s.schema === 16 || s.schema === 17 || s.schema === 18 || s.schema === 19)
        s.schema = SAVE_SCHEMA;
    assert(obj(s.progress));
    const p = s.progress;
    assert(list(p.defeated, enemyIds) && list(p.cards, beastIds));
    assert((s.schema === 12 || (s.schema === 13 || s.schema === SAVE_SCHEMA)) || !p.cards.some(id => ['frost', 'glacier', 'cinder', 'basalt'].includes(id)));
    assert((s.schema === 13 || s.schema === SAVE_SCHEMA) || !p.cards.some(id => ['thorn', 'ray', 'tide', 'phoenix', 'quartz', 'harpy', 'scarab', 'leviathan', 'eclipse', 'iron', 'aether'].includes(id)));
    const hunting = s.schema === SAVE_SCHEMA;
    const xp = p.defeated.reduce((n, id) => n + XP_REWARDS[id as EnemyId], 0);
    assert(p.xp === xp && p.cards.includes('aqua') && p.cards.every(id => id === 'aqua' || p.defeated instanceof Array && p.defeated.includes(id)) && (hunting || p.cards.length === p.defeated.length + 1));
    const beastXp: Progress['beastXp'] = {};
    if ((s.schema === 3 || s.schema === 4 || s.schema === 5 || (s.schema === 6 || (s.schema === 7 || (s.schema === 8 || (s.schema === 9 || s.schema === 10 || (s.schema === 11 || (s.schema === 12 || (s.schema === 13 || s.schema === SAVE_SCHEMA))))))))) {
        assert(obj(p.beastXp));
        assert(Object.keys(p.beastXp).length === p.cards.length);
        for (const id of p.cards) {
            const value = p.beastXp[id];
            assert(int(value, 0, xp + Math.max(440, (BEASTS[id as BeastId].level - 1) * 40)));
            beastXp[id as BeastId] = value;
        }
    }
    else
        for (const id of p.cards)
            beastXp[id as BeastId] = xp;
    const progress: Progress = { xp, cards: p.cards, defeated: p.defeated, beastXp };
    if (p.beastTalents !== undefined) {
        assert(validBeastTalents(p.beastTalents, progress));
        progress.beastTalents = p.beastTalents;
    }
    if (p.beastSkillMastery !== undefined) {
        assert(validSkillMastery(p.beastSkillMastery, progress));
        progress.beastSkillMastery = p.beastSkillMastery;
    }
    assert(list(s.team, p.cards) && s.team.length >= 1 && s.team.length <= 3);
    const team = s.team as BeastId[];
    assert(obj(s.health));
    const health: Health = {};
    for (const [id, n] of Object.entries(s.health)) {
        assert(p.cards.includes(id) && int(n, 0, scaledBeast(id as BeastId, progress).hp));
        health[id as BeastId] = n;
    }
    assert(list(s.cleared, p.defeated));
    const cleared = s.cleared;
    let respawns: Respawns | undefined;
    if (s.respawns !== undefined) {
        assert(hunting && obj(s.respawns));
        respawns = {};
        for (const [key, until] of Object.entries(s.respawns)) {
            if (key === NOCTYL_TRIAL_ID) {
                assert(sourceSchema >= 20 && int(until, 0, Number.MAX_SAFE_INTEGER));
                respawns[key] = until;
                continue;
            }
            const [zone, id, ...rest] = key.split(':');
            const valid = id === undefined ? progress.defeated.includes(key) : sourceSchema >= 20 && !rest.length && isEchoTower(zone) && (encountersFor(zone).some(e => e.id === id) || isRetiredEchoEncounter(zone, id)) && progress.defeated.includes(id);
            assert(valid && int(until, 0, Number.MAX_SAFE_INTEGER));
            if (id === undefined || !isRetiredEchoEncounter(zone, id))
                respawns[key as RespawnKey] = until;
        }
    }
    assert(obj(s.bag));
    const b = s.bag;
    assert(obj(b.items) && list(b.gathered, ALL_RESOURCES.map(r => r.id)) && list(b.rewarded, ['moss', 'ember']) && Array.isArray(b.crafted) && b.crafted.every(validGearId) && new Set(b.crafted).size === b.crafted.length && obj(b.equipment));
    assert(s.schema === 10 || (s.schema === 11 || (s.schema === 12 || (s.schema === 13 || s.schema === SAVE_SCHEMA))) || b.crafted.every(id => ['claws', 'armor', 'crystal', 'charm'].includes(id)));
    // Copies must have a consecutive ID sequence per recipe; no phantom first copy.
    const copyCounts = new Map<string, number>();
    for (const id of b.crafted as GearId[]) {
        const base = gearBaseId(id), n = (copyCounts.get(base) ?? 0) + 1;
        assert(id === (n === 1 ? base : `${base}:${n}`));
        copyCounts.set(base, n);
    }
    const bag: Bag = { items: {}, gathered: b.gathered, rewarded: b.rewarded, crafted: b.crafted as GearId[], equipment: {} };
    if (b.npcTips !== undefined) {
        assert(list(b.npcTips, ['city:mentor', 'city:smith', 'city:inn', 'city:guild', 'city:merchant', 'city2:inn', 'city2:guild', 'city2:merchant']));
        bag.npcTips = b.npcTips;
    }
    for (const [id, n] of Object.entries(b.items)) {
        assert(own(ITEMS, id) && int(n, 0, (s.schema === 7 || (s.schema === 8 || (s.schema === 9 || s.schema === 10 || (s.schema === 11 || (s.schema === 12 || (s.schema === 13 || s.schema === SAVE_SCHEMA)))))) ? 10000000 : 16));
        bag.items[id as ItemId] = n;
    }
    assert(bag.rewarded.every(id => progress.defeated.includes(id)) && progress.defeated.filter(id => id === 'moss' || id === 'ember').every(id => bag.rewarded.includes(id)));
    if (b.hunts !== undefined) {
        assert((sourceSchema === 15 || sourceSchema === 16 || sourceSchema === 17 || sourceSchema === 18 || sourceSchema >= 19 && sourceSchema <= SAVE_SCHEMA) && obj(b.hunts));
        bag.hunts = {};
        for (const [id, r] of Object.entries(b.hunts)) {
            assert(own(LOOT_RULES, id) && progress.defeated.includes(id) && obj(r) && int(r.wins, 1, HUNT_LIMIT) && int(r.repeats, 0, r.wins) && r.wins - r.repeats <= 1 && int(r.drops, 0, r.wins - (id === 'moss' || id === 'ember' ? r.wins - r.repeats : 0)));
            bag.hunts[id as EnemyId] = { wins: r.wins, repeats: r.repeats, drops: r.drops };
        }
    }
    if (b.resourceHarvests !== undefined) {
        assert((sourceSchema === 16 || sourceSchema === 17 || sourceSchema === 18 || sourceSchema >= 19 && sourceSchema <= SAVE_SCHEMA) && obj(b.resourceHarvests));
        bag.resourceHarvests = {};
        for (const [id, value] of Object.entries(b.resourceHarvests)) {
            assert(bag.gathered.includes(id) && obj(value) && int(value.count, 1, RESOURCE_HARVEST_LIMIT) && int(value.readyAt, 0, Number.MAX_SAFE_INTEGER));
            bag.resourceHarvests[id as Resource['id']] = { count: value.count, readyAt: value.readyAt };
        }
    }
    if (b.exploration !== undefined) {
        const e = b.exploration;
        assert((sourceSchema === 18 || sourceSchema >= 19 && sourceSchema <= SAVE_SCHEMA) && obj(e) && list(e.visited, REGIONS) && list(e.waypoints, WAYPOINTS.map(w => w.id)) && list(e.treasures, EXPLORATION_LOOT.map(t => t.id)));
        const exploration = e as unknown as Exploration;
        assert(WAYPOINTS.every(w => !exploration.waypoints.includes(w.id) || exploration.visited.includes(w.zone)) && EXPLORATION_LOOT.every(t => !exploration.treasures.includes(t.id) || (exploration.visited.includes(regionFor(t.zone)) && (!('requires' in t) || exploration.treasures.includes(t.requires)))));
        bag.exploration = { visited: [...exploration.visited], waypoints: [...exploration.waypoints], treasures: [...exploration.treasures] };
    }
    if (b.summoner !== undefined) {
        assert(sourceSchema >= 19 && sourceSchema <= SAVE_SCHEMA && validSummoner(b.summoner, progress));
        bag.summoner = { ranks: { ...b.summoner.ranks }, specialization: b.summoner.specialization };
    }
    // Reconcile material balances against gathered nodes, trophies and known recipes.
    const totals: Partial<Record<ItemId, number>> = {};
    for (const r of ALL_RESOURCES)
        if (bag.gathered.includes(r.id))
            totals[r.kind] = (totals[r.kind] ?? 0) + r.amount * (bag.resourceHarvests?.[r.id]?.count ?? 1);
    if (bag.rewarded.includes('moss'))
        totals.mossEssence = 1;
    if (bag.rewarded.includes('ember'))
        totals.fireEssence = 1;
    for (const [id, n] of Object.entries(huntMaterials(bag.hunts))) {
        const key = id as ItemId;
        totals[key] = (totals[key] ?? 0) + n;
    }
    for (const [id, n] of Object.entries(treasureMaterials(bag))) {
        const key = id as ItemId;
        totals[key] = (totals[key] ?? 0) + n;
    }
    for (const id of bag.crafted)
        for (const [k, n] of Object.entries(gearRecipe(id).cost)) {
            const key = k as ItemId;
            totals[key] = (totals[key] ?? 0) - n;
        }
    if (b.gearUpgrades !== undefined) {
        assert((sourceSchema === 17 || sourceSchema === 18 || sourceSchema >= 19 && sourceSchema <= SAVE_SCHEMA) && obj(b.gearUpgrades));
        bag.gearUpgrades = {};
        for (const [id, n] of Object.entries(b.gearUpgrades)) {
            assert(bag.crafted.includes(id as GearId) && int(n, 1, MAX_GEAR_UPGRADE));
            bag.gearUpgrades[id as GearId] = n;
            for (let level = 1; level <= n; level++)
                for (const [k, c] of Object.entries(gearUpgradeCost(id as GearId, level))) {
                    const key = k as ItemId;
                    totals[key] = (totals[key] ?? 0) - c;
                }
        }
    }
    if ((s.schema === 8 || (s.schema === 9 || s.schema === 10 || (s.schema === 11 || (s.schema === 12 || (s.schema === 13 || s.schema === SAVE_SCHEMA))))) && b.quests !== undefined) {
        const q = b.quests;
        assert(obj(q) && list(q.accepted, QUEST_IDS) && list(q.claimed, q.accepted));
        bag.quests = { accepted: q.accepted as QuestId[], claimed: q.claimed as QuestId[] };
        assert(bag.quests.accepted.every(id => bag.quests!.claimed.filter(other => other !== id).length >= requiredContracts(id)));
        assert(bag.quests.claimed.every((id, index) => index >= requiredContracts(id) && questProgress(id, bag, progress) >= QUESTS[id].goal));
    }
    if (b.storyStep !== undefined) {
        assert((s.schema === 13 || s.schema === SAVE_SCHEMA) && validStoryStep(b.storyStep, bag, progress));
        bag.storyStep = b.storyStep;
    }
    if ((s.schema === 7 || (s.schema === 8 || (s.schema === 9 || s.schema === 10 || (s.schema === 11 || (s.schema === 12 || (s.schema === 13 || s.schema === SAVE_SCHEMA)))))) && b.economy !== undefined) {
        const e = b.economy;
        assert(obj(e) && obj(e.bought) && obj(e.sold) && int(e.used, 0, 1000000));
        const ledger: Economy = { bought: {}, sold: {}, used: e.used };
        for (const mode of ['bought', 'sold'] as const)
            for (const [id, n] of Object.entries(e[mode] as Record<string, unknown>)) {
                assert((ALL_MARKET_ITEMS as readonly string[]).includes(id) && int(n, 1, 1000000));
                ledger[mode][id as TradeId] = n;
            }
        if (e.brewed !== undefined) {
            assert((s.schema === 9 || s.schema === 10 || (s.schema === 11 || (s.schema === 12 || (s.schema === 13 || s.schema === SAVE_SCHEMA)))) && int(e.brewed, 1, 1000000));
            ledger.brewed = e.brewed;
        }
        bag.economy = ledger;
        for (const id of MARKET_MATERIALS)
            totals[id] = (totals[id] ?? 0) + (ledger.bought[id] ?? 0) - (ledger.sold[id] ?? 0);
        totals.herb = (totals.herb ?? 0) - (ledger.brewed ?? 0) * POTION_HERBS;
        assert(goldBalance(bag, progress) >= 0 && potionCount(bag) >= 0);
    }
    for (const k of Object.keys(ITEMS) as ItemId[])
        assert((totals[k] ?? 0) === (bag.items[k] ?? 0));
    const worn = new Set<string>();
    for (const [id, gear] of Object.entries(b.equipment)) {
        assert(p.cards.includes(id) && obj(gear));
        const loadout: Loadout = {};
        for (const [slot, g] of Object.entries(gear)) {
            assert(own(SLOT_NAMES, slot) && typeof g === 'string' && bag.crafted.includes(g as GearId) && gearRecipe(g as GearId).slot === slot && !worn.has(g));
            worn.add(g);
            loadout[slot as Slot] = g as GearId;
        }
        bag.equipment[id as BeastId] = loadout;
    }
    assert(s.zone === 'clearing' || s.zone === 'tower' || ((s.schema === 4 || s.schema === 5 || (s.schema === 6 || (s.schema === 7 || (s.schema === 8 || (s.schema === 9 || s.schema === 10 || (s.schema === 11 || (s.schema === 12 || (s.schema === 13 || s.schema === SAVE_SCHEMA)))))))) && s.zone === 'city') || ((s.schema === 5 || (s.schema === 6 || (s.schema === 7 || (s.schema === 8 || (s.schema === 9 || s.schema === 10 || (s.schema === 11 || (s.schema === 12 || (s.schema === 13 || s.schema === SAVE_SCHEMA)))))))) && s.zone === 'forest') || ((s.schema === 6 || (s.schema === 7 || (s.schema === 8 || (s.schema === 9 || s.schema === 10 || (s.schema === 11 || (s.schema === 12 || (s.schema === 13 || s.schema === SAVE_SCHEMA))))))) && s.zone === 'tower2') || ((s.schema === 11 || (s.schema === 12 || (s.schema === 13 || s.schema === SAVE_SCHEMA))) && s.zone === 'city2') || ((s.schema === 12 || (s.schema === 13 || s.schema === SAVE_SCHEMA)) && (s.zone === 'tower3' || s.zone === 'tower4')) || ((s.schema === 13 || s.schema === SAVE_SCHEMA) && (s.zone === 'tower5' || s.zone === 'tower6' || s.zone === 'tower7' || s.zone === 'tower8' || s.zone === 'tower9' || s.zone === 'tower10')) || (sourceSchema >= 20 && (s.zone === 'valley' || typeof s.zone === 'string' && isEchoTower(s.zone))));
    const zone = s.zone;
    const echo = echoProgress(bag.quests?.claimed, bag.exploration?.treasures);
    assert(ECHO_TRIALS.filter(t => bag.exploration?.treasures.includes(t.id)).length === echo.cleared);
    assert(ECHO_PUZZLES.every(p => !(bag.exploration?.treasures.includes(p.rune) || bag.exploration?.treasures.includes(p.cache)) || canVisitEcho(p.zone, echo)));
    assert(respawns?.[NOCTYL_TRIAL_ID] === undefined || bag.exploration?.treasures.includes(NOCTYL_TRIAL_ID));
    assert(!isEchoTower(zone) || canVisitEcho(zone, echo));
    assert(!isTower(zone) || isEchoTower(zone) || towerUnlocked(progress.defeated, bag.crafted));
    assert(zone !== 'tower2' || secondFloorUnlocked(progress.defeated));
    assert(zone !== 'tower3' || thirdFloorUnlocked(progress.defeated));
    assert(zone !== 'tower4' || fourthFloorUnlocked(progress.defeated));
    assert(zone !== 'tower5' || fifthFloorUnlocked(progress.defeated));
    assert(zone !== 'tower6' || sixthFloorUnlocked(progress.defeated));
    assert(zone !== 'tower7' || seventhFloorUnlocked(progress.defeated));
    assert(zone !== 'tower8' || eighthFloorUnlocked(progress.defeated));
    assert(zone !== 'tower9' || ninthFloorUnlocked(progress.defeated));
    assert(zone !== 'tower10' || tenthFloorUnlocked(progress.defeated));
    assert(!progress.defeated.includes('aether') || tenthFloorUnlocked(progress.defeated));
    assert(obj(s.position) && finite(s.position.x) && finite(s.position.z));
    let position = { x: s.position.x, z: s.position.z };
    if (!freePoint(position, zone))
        position = { ...(zone === 'valley' ? VALLEY_START : zone === 'forest' ? FOREST_START : zone === 'city2' ? CITY2_START : zone === 'city' ? CITY_START : (isTower(zone) && zone !== 'tower') ? TOWER2_START : zone === 'tower' ? TOWER_START : START) };
    let battle: Battle | null = null;
    if (s.battle !== null) {
        const r = s.battle;
        assert(obj(r) && obj(r.enemy) && own(ENEMIES, r.enemy.id));
        const enemyId = r.enemy.id as EnemyId;
        const trial = towerTrial(r.enemy.trial);
        const retired = sourceSchema >= 20 && r.enemy.trial === undefined && isRetiredEchoEncounter(zone, enemyId);
        assert(r.enemy.trial === undefined ? retired || encountersFor(zone).some(e => e.id === enemyId) : !!trial && hunting && trial.zone === zone && trial.enemy === enemyId && (trial.id === NOCTYL_TRIAL_ID || !bag.exploration?.treasures.includes(trial.id)));
        assert((hunting || !cleared.includes(enemyId)) && Array.isArray(r.team) && r.team.length === team.length && int(r.turn, 1, 1000000) && typeof r.activeId === 'string' && team.includes(r.activeId as BeastId));
        if (trial?.id === 'echo-cordis' && Math.hypot(position.x - trial.x, position.z - trial.z) > 2)
            position = { x: trial.x, z: trial.z };
        const normal = createBattle(enemyId, progress, team, health, bag.equipment, bag.gearUpgrades, summonerBonus(bag.summoner));
        let base = trial ? withTowerTrial(normal, trial) : normal;
        assert(r.encounterBalance === undefined || r.encounterBalance === 28 && r.duo === true && team.length === 2 && Array.isArray(r.deployed) && r.deployed.length === 2);
        if (r.encounterBalance === 28) {
            const enemy = duoEnemyStats(base.enemy);
            base = { ...base, enemy, enemyHp: enemy.hp, encounterBalance: 28 };
        }
        assert(int(r.enemyHp, 0, base.enemy.hp));
        const roster = base.team.map((f, i) => {
            const a = (r.team as unknown[])[i];
            assert(obj(a) && a.id === f.id && int(a.hp, 0, r.duo ? f.beast.hp : f.hp) && int(a.energy, 0, MAX_ENERGY) && int(a.cooldown, 0, innateCooldown(f.beast, 'skill')));
            const next = { ...f, hp: a.hp, energy: a.energy, cooldown: a.cooldown };
            if (a.extraCooldowns !== undefined) {
                assert(obj(a.extraCooldowns));
                const cds: Partial<Record<ExtraSkill, number>> = {};
                for (const [k, v] of Object.entries(a.extraCooldowns)) {
                    if ((s.schema === 1 || s.schema === 2) && k === 'quick') {
                        assert(int(v, 1, 1));
                        continue;
                    }
                    assert(COOLDOWN_SKILLS.some(x => x === k) && int(v, 1, k === 'ward' && ![24, 25, 26, 27, 28, 210].includes(Number(s.combatRules)) ? 4 : skillRule(f.beast, k as ExtraSkill).cd) && (k !== 'weapon' || hasWeaponSkill(f.beast)));
                    cds[k as ExtraSkill] = Math.min(v, skillRule(f.beast, k as ExtraSkill).cd);
                }
                if (Object.keys(cds).length)
                    next.extraCooldowns = cds;
            }
            return next;
        });
        const activeId = r.activeId as BeastId;
        const active = roster.find(f => f.id === activeId)!;
        assert(r.duo === undefined || r.duo === true && team.length <= 2);
        const status = r.duo && roster.every(f => f.hp === 0) ? 'defeat' : r.enemyHp === 0 ? 'victory' : roster.every(f => f.hp === 0) ? 'defeat' : 'active';
        assert(r.status === status && (status !== 'victory' || active.hp > 0) && (!r.duo || status !== 'active' || active.hp > 0));
        assert(Array.isArray(r.log) && r.log.length > 0 && r.log.every(x => typeof x === 'string') && (r.lastAction === null || r.lastAction === 'attack' || r.lastAction === 'skill' || r.lastAction === 'guard' || r.lastAction === 'switch' || COOLDOWN_SKILLS.some(x => x === r.lastAction) || ((s.schema === 1 || s.schema === 2) && r.lastAction === 'quick')));
        let deployed: BeastId[];
        if ((s.schema === 3 || s.schema === 4 || s.schema === 5 || (s.schema === 6 || (s.schema === 7 || (s.schema === 8 || (s.schema === 9 || s.schema === 10 || (s.schema === 11 || (s.schema === 12 || (s.schema === 13 || s.schema === SAVE_SCHEMA))))))))) {
            assert(list(r.deployed, team) && r.deployed.includes(activeId));
            deployed = r.deployed as BeastId[];
            if (r.duo)
                assert(roster.every(f => f.hp === 0 || deployed.includes(f.id)));
        }
        else {
            deployed = [activeId];
        }
        battle = { ...base, ...(r.duo ? { duo: true } : {}), team: roster, deployed, activeId, ally: active.beast, allyHp: active.hp, energy: active.energy, cooldown: active.cooldown, enemyHp: r.enemyHp, turn: r.turn, status, log: r.log.slice(-100), lastAction: (r.lastAction === 'quick' ? null : r.lastAction) as Battle["lastAction"] };
        if (r.boss !== undefined) {
            assert(validBossState(r.boss, battle));
            const { phase, charge, ready, recovery, lastPattern, echo } = r.boss;
            battle.boss = { phase, charge, ready, recovery, lastPattern, echo };
        }
        if (r.initiativeTie !== undefined) {
            assert(r.initiativeTie === 'ally' || r.initiativeTie === 'enemy');
            battle.initiativeTie = r.initiativeTie;
        }
        if (r.captureRoll !== undefined) {
            assert(hunting && finite(r.captureRoll) && r.captureRoll >= 0 && r.captureRoll < 1);
            battle.captureRoll = r.captureRoll;
        }
        if (r.lootRoll !== undefined) {
            assert((sourceSchema === 15 || sourceSchema === 16 || sourceSchema === 17 || sourceSchema === 18 || sourceSchema >= 19 && sourceSchema <= SAVE_SCHEMA) && finite(r.lootRoll) && r.lootRoll >= 0 && r.lootRoll < 1);
            battle.lootRoll = r.lootRoll;
        }
        if (r.tactics !== undefined) {
            const t = r.tactics;
            assert(obj(t) && obj(t.allies) && validCombat(t.enemy, base.enemy.hp) && int(t.enemyEnergy, 0, MAX_ENERGY) && obj(t.enemyCd));
            assert(Object.keys(t.allies).length === roster.length);
            for (const f of roster)
                assert(validCombat(t.allies[f.id], f.beast.hp, Object.values(f.beast.skillMastery ?? {}).includes('effect')));
            for (const [k, v] of Object.entries(t.enemyCd))
                assert(['skill', 'heavy', 'ward'].includes(k) && int(v, 1, k === 'ward' && ![24, 25, 26, 27, 28, 210].includes(Number(s.combatRules)) ? 4 : innateCooldown(base.enemy, k as 'skill' | 'heavy' | 'ward')));
            battle.tactics = t as unknown as Tactics;
            if (![24, 25, 26, 27, 28, 210].includes(Number(s.combatRules))) {
                if (battle.tactics.enemyCd.ward)
                    battle.tactics.enemyCd.ward = Math.min(battle.tactics.enemyCd.ward, innateCooldown(base.enemy, 'ward'));
                for (const f of roster) {
                    const st = battle.tactics.allies[f.id]!;
                    if (!['sentinel', 'obsidian', 'basalt', 'tide', 'quartz'].includes(f.id)) {
                        st.shield = 0;
                        delete st.shieldRounds;
                    }
                    if (f.id === 'quartz') {
                        st.ready = false;
                        st.count = 0;
                    }
                }
                if (!base.enemy.trial && !['sentinel', 'obsidian', 'basalt', 'tide', 'quartz'].includes(base.enemy.id)) {
                    battle.tactics.enemy.shield = 0;
                    delete battle.tactics.enemy.shieldRounds;
                }
            }
            if (![25, 26, 27, 28, 210].includes(Number(s.combatRules))) {
                if (battle.tactics.allies.eclipse)
                    battle.tactics.allies.eclipse.used = false;
                if (base.enemy.id === 'eclipse' && !base.enemy.trial)
                    battle.tactics.enemy.used = false;
            }
            // Old universal guard cannot carry into the first new round after restoring a VFX save.
            if (![22, 23, 24, 25, 26, 27, 28, 210].includes(Number(s.combatRules))) {
                for (const state of [battle.tactics.enemy, ...Object.values(battle.tactics.allies)]) {
                    if (!state)
                        continue;
                    state.guarded = false;
                    // Legacy shields lacked a timer; retire them without changing HP or energy.
                    state.shield = 0;
                    delete state.shieldRounds;
                    delete state.shieldLock;
                }
            }
        }
        if (retired && status !== 'victory')
            battle = null;
    }
    return { zone, position, progress, team, health, cleared, bag, battle, ...(respawns !== undefined ? { respawns } : {}) };
}
