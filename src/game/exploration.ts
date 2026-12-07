import { changeGold } from './wallet.ts';
import { isStarTower, canVisitStar } from './starTower.ts';
import { freePoint, frontierOpen, isFrontier, isTower, type Point, type Zone } from './world.ts';
import type { Bag, ItemId } from './inventory.ts';
import type { Battle } from './battle.ts';
import { TOWER_TRIALS, towerTrial, type TowerTrial, type TowerTrialId } from './towerTrials.ts';
import { NOCTYL_TRIAL_ID, canVisitEcho, echoProgress, isEchoTower } from './echoTower.ts';
import { STAR_BOSS_ID, starBossRespawnRemaining, noctylRespawnRemaining, isRoamingTrial, type Respawns } from './hunting.ts';
export const REGIONS = ['city', 'clearing', 'forest', 'city2', 'tower', 'valley', 'echo', 'grove', 'ridge', 'star'] as const;
export type Region = typeof REGIONS[number];
export const REGION_NAMES: Record<Region, string> = { city: 'Рассветная гавань', clearing: 'Поляна пробуждения', forest: 'Шепчущий лес', city2: 'Лунный берег', tower: 'Первая башня', valley: 'Кристальная долина', echo: 'Башня кристального эха', grove: 'Златолесье', ridge: 'Сумеречный кряж', star: 'Башня звёздной печати' };
export const regionFor = (zone: Zone): Region => isStarTower(zone) ? 'star' : isEchoTower(zone) ? 'echo' : isTower(zone) ? 'tower' : zone as Region;
export const WAYPOINTS = [{ id: 'dawn', zone: 'city', x: 3, z: 0, name: 'Маяк Рассвета' }, { id: 'moon', zone: 'city2', x: -3, z: 0, name: 'Лунный маяк' }, { id: 'golden', zone: 'grove', x: 0, z: 5, name: 'Маяк Златолесья' }, { id: 'twilight', zone: 'ridge', x: 0, z: 0, name: 'Маяк Сумерек' }] as const;
export type Waypoint = typeof WAYPOINTS[number];
export const TREASURES = [
    { id: 'clearing-chest', zone: 'clearing', x: -22, z: 12, name: 'Сундук странника', kind: 'chest', gold: 12, items: { wood: 2, ore: 1 } },
    { id: 'clearing-ruin', zone: 'clearing', x: 21, z: -20, name: 'Осколок древнего алтаря', kind: 'ruin', gold: 8, items: { rune: 1 } },
    { id: 'forest-chest', zone: 'forest', x: 22, z: 19, name: 'Забытый сундук', kind: 'chest', gold: 18, items: { silver: 2, herb: 2 } },
    { id: 'forest-ruin', zone: 'forest', x: 7, z: -16, name: 'Печать древних руин', kind: 'ruin', gold: 12, items: { rune: 1, silver: 1 } },
] as const;
export const TOWER_TREASURES = [
    { id: 'tower-runic-cache', zone: 'tower', x: -14, z: 0, name: 'Тайник рунописца', kind: 'chest', gold: 10, items: { rune: 1, ore: 1 } },
    { id: 'tower-obsidian-cache', zone: 'tower2', x: 15, z: -5, name: 'Алтарь обсидиановых стражей', kind: 'ruin', gold: 14, items: { rune: 1, silver: 1 } },
    { id: 'tower-frost-cache', zone: 'tower3', x: -14, z: -8, name: 'Сундук под инеем', kind: 'chest', gold: 16, items: { herb: 2, silver: 1 } },
    { id: 'tower-ember-cache', zone: 'tower4', x: 15, z: -6, name: 'Заначка литейщика', kind: 'chest', gold: 18, items: { ore: 3, fireEssence: 1 } },
    { id: 'tower-thorn-cache', zone: 'tower5', x: -14, z: 2, name: 'Сокровище под терновником', kind: 'ruin', gold: 20, items: { herb: 3, mossEssence: 1 } },
] as const;
export const UPPER_TOWER_PUZZLES = [
    { zone: 'tower6', x: 15, z: 2, rune: 'cistern-rune', name: 'Руна отлива', cache: 'cistern-cache', reward: 'Потайной ларь цистерны', gold: 22, items: { silver: 2, herb: 2 } },
    { zone: 'tower7', x: -14, z: -8, rune: 'archive-rune', name: 'Печать рукописей', cache: 'archive-cache', reward: 'Скрытый архивный ларь', gold: 24, items: { rune: 2, wood: 2 } },
    { zone: 'tower8', x: 15, z: -6, rune: 'engine-rune', name: 'Руна механизма', cache: 'engine-cache', reward: 'Отсек мастерской', gold: 26, items: { ore: 3, silver: 2 } },
    { zone: 'tower9', x: -15, z: 1, rune: 'eclipse-rune', name: 'Руна сумерек', cache: 'eclipse-cache', reward: 'Ларь под печатью затмения', gold: 28, items: { rune: 2, herb: 3 } },
    { zone: 'tower10', x: 14, z: -10, rune: 'sanctum-rune', name: 'Печать хранителя', cache: 'sanctum-cache', reward: 'Архив хранителя', gold: 32, items: { rune: 3, silver: 2 } },
] as const;
export const ECHO_PUZZLES = [
    { zone: 'echo6', x: 15, z: 3, rune: 'echo-garden-rune', name: 'Руна цветения', cache: 'echo-garden-cache', reward: 'Тайник малахитового сада', gold: 31, items: { echoReed: 3, prismChip: 2 } },
    { zone: 'echo7', x: -15, z: -8, rune: 'echo-mirror-rune', name: 'Руна зеркального луча', cache: 'echo-mirror-cache', reward: 'Ларь за отражением', gold: 34, items: { riverPearl: 2, echoAmber: 1 } },
    { zone: 'echo8', x: 16, z: -7, rune: 'echo-resonator-rune', name: 'Руна нижнего резонатора', cache: 'echo-resonator-cache', reward: 'Ящик настройщика', gold: 38, items: { veinOre: 3, echoAmber: 2 } },
] as const;
const PUZZLES = [...UPPER_TOWER_PUZZLES, ...ECHO_PUZZLES] as const;
const UPPER_RUNES = PUZZLES.map(({ rune, name, zone, x, z }) => ({ id: rune, name, zone, x, z, kind: 'rune' as const, gold: 0, items: {} }));
const UPPER_CACHES = PUZZLES.map(({ cache, reward, rune, zone, x, z, gold, items }) => ({ id: cache, name: reward, requires: rune, zone, x, z, gold, items, kind: 'chest' as const }));
export const VALLEY_TREASURES = [
    { id: 'echo-survey-seal', zone: 'valley', x: 15, z: -15, name: 'Печать кристального эха', kind: 'ruin', gold: 14, items: { prismChip: 1 } },
    { id: 'valley-shallows-cache', zone: 'valley', x: -15, z: 11, name: 'Ларь у ручья', kind: 'chest', gold: 19, items: { riverPearl: 1 } },
] as const;
export const FRONTIER_TREASURES = [
    { id: 'grove-sun-seal', zone: 'grove', x: 0, z: -13, name: 'Печать солнечной арки', kind: 'ruin', gold: 45, items: { rune: 3, echoReed: 2 } },
    { id: 'grove-wood-cache', zone: 'grove', x: -19, z: 15, name: 'Ларь лесных хранителей', kind: 'chest', gold: 35, items: { herb: 3, wood: 4 } },
    { id: 'ridge-star-seal', zone: 'ridge', x: 16, z: -19, name: 'Печать звёздного тракта', kind: 'ruin', gold: 55, items: { prismChip: 4, veinOre: 3 } },
    { id: 'ridge-miner-cache', zone: 'ridge', x: -16, z: 15, name: 'Тайник геолога', kind: 'chest', gold: 40, items: { silver: 3, veinOre: 2 } },
] as const;
export const ALL_TREASURES = [...TREASURES, ...TOWER_TREASURES, ...UPPER_CACHES, ...VALLEY_TREASURES, ...FRONTIER_TREASURES] as const;
export const EXPLORATION_LOOT = [...ALL_TREASURES, ...UPPER_RUNES, ...TOWER_TRIALS] as const;
export type Treasure = typeof ALL_TREASURES[number] | typeof UPPER_RUNES[number];
export const STAR_REPEAT_GOLD = 90;
export const STAR_REPEAT_LIMIT = 10000;
export type Exploration = {
    starRepeats?: number;
    starRewardAt?: number;
    visited: Region[];
    waypoints: Waypoint['id'][];
    treasures: (Treasure['id'] | TowerTrialId)[];
};
export const emptyExploration = (): Exploration => ({ visited: [], waypoints: [], treasures: [] });
export function visitRegion(bag: Bag, zone: Zone): Bag { const region = regionFor(zone), e = bag.exploration ?? emptyExploration(); return e.visited.includes(region) ? bag : { ...bag, exploration: { ...e, visited: [...e.visited, region] } }; }
export const EXPLORATION_RANGE = 2;
const near = (p: Point, o: Point) => Math.hypot(p.x - o.x, p.z - o.z) <= EXPLORATION_RANGE;
export function explorationLootAvailable(node: typeof EXPLORATION_LOOT[number], exploration?: Exploration, respawns: Respawns = {}, now = 0): boolean {
    if (node.id.startsWith('elite-') && !exploration?.treasures.includes(STAR_BOSS_ID))
        return false;
    if (node.id === STAR_BOSS_ID)
        return starBossRespawnRemaining(respawns, now) === 0;
    if (node.id === NOCTYL_TRIAL_ID)
        return noctylRespawnRemaining(respawns, now) === 0;
    return !exploration?.treasures.includes(node.id) && (!('requires' in node) || !!exploration?.treasures.includes(node.requires));
}
export function nearestExploration(p: Point, zone: Zone, bag: Bag, respawns?: Respawns, now = 0, noctylPosition?: Point): Waypoint | Treasure | TowerTrial | null { return WAYPOINTS.find(w => w.zone === zone && near(p, w) && !bag.exploration?.waypoints.includes(w.id)) ?? EXPLORATION_LOOT.find(t => t.zone === zone && (t.id !== STAR_BOSS_ID || !!noctylPosition) && near(p, isRoamingTrial(t.id) && noctylPosition ? noctylPosition : t) && explorationLootAvailable(t, bag.exploration, respawns, now)) ?? null; }
export function discover(bag: Bag, id: string, p: Point, zone: Zone, inBattle = false): Bag {
    if (inBattle || (isStarTower(zone) && !canVisitStar(zone, echoProgress(bag.quests?.claimed, bag.exploration?.treasures))) || (isFrontier(zone) && !frontierOpen(echoProgress(bag.quests?.claimed, bag.exploration?.treasures))) || (isEchoTower(zone) && !canVisitEcho(zone, echoProgress(bag.quests?.claimed, bag.exploration?.treasures))))
        return bag;
    const target = nearestExploration(p, zone, bag);
    if (!target || target.id !== id || ('kind' in target && target.kind === 'trial'))
        return bag;
    const visited = visitRegion(bag, zone), e = visited.exploration!;
    if (!('kind' in target))
        return { ...visited, exploration: { ...e, waypoints: [...e.waypoints, target.id] } };
    return grantExplorationLoot(visited, e, target);
}
function grantExplorationLoot(bag: Bag, e: Exploration, target: Treasure | TowerTrial): Bag {
    const items = { ...bag.items };
    for (const [key, n] of Object.entries(target.items)) {
        const k = key as ItemId;
        items[k] = (items[k] ?? 0) + n;
    }
    return changeGold({ ...bag, items, exploration: { ...e, treasures: [...e.treasures, target.id] } }, target.gold);
}
export function claimTrialVictory(bag: Bag, battle: Battle): Bag {
    const trial = towerTrial(battle.enemy.trial);
    if (!trial || battle.status !== 'victory' || battle.enemy.id !== trial.enemy || bag.exploration?.treasures.includes(trial.id))
        return bag;
    if (trial.id.startsWith('elite-') && !bag.exploration?.treasures.includes(STAR_BOSS_ID))
        return bag;
    if (isStarTower(trial.zone) && !canVisitStar(trial.zone, echoProgress(bag.quests?.claimed, bag.exploration?.treasures)))
        return bag;
    if (isEchoTower(trial.zone) && !canVisitEcho(trial.zone, echoProgress(bag.quests?.claimed, bag.exploration?.treasures)))
        return bag;
    const visited = visitRegion(bag, trial.zone);
    return grantExplorationLoot(visited, visited.exploration!, trial);
}
export function cityTravelDestination(bag: Bag, zone: Zone, p: Point, id: string, inBattle = false): {
    zone: Zone;
    position: Point;
} | null {
    if (inBattle)
        return null;
    const from = WAYPOINTS.find(w => w.zone === zone && near(p, w)), to = WAYPOINTS.find(w => w.id === id);
    if (!from || !to || ((isFrontier(from.zone) || isFrontier(to.zone)) && !frontierOpen(echoProgress(bag.quests?.claimed, bag.exploration?.treasures))) || from === to || !bag.exploration?.waypoints.includes(from.id) || !bag.exploration.waypoints.includes(to.id))
        return null;
    const position = { x: to.x, z: to.z };
    return freePoint(position, to.zone) ? { zone: to.zone, position } : null;
}
export function grantStarRepeat(bag: Bag, battle: Battle, respawns: Respawns, now: number): Bag {
    const e = bag.exploration;
    if (!e?.treasures.includes(STAR_BOSS_ID) || battle.status !== 'victory' || battle.enemy.trial !== STAR_BOSS_ID || battle.enemy.id !== 'aether' || !Number.isSafeInteger(now) || now < 0 || starBossRespawnRemaining(respawns, now) > 0 || (e.starRepeats ?? 0) >= STAR_REPEAT_LIMIT || (e.starRewardAt !== undefined && now - e.starRewardAt < 180000))
        return bag;
    return changeGold({ ...bag, items: { ...bag.items, prismChip: (bag.items.prismChip ?? 0) + 2, rune: (bag.items.rune ?? 0) + 1 }, exploration: { ...e, starRepeats: (e.starRepeats ?? 0) + 1, starRewardAt: now } }, STAR_REPEAT_GOLD);
}
export function treasureGold(bag: Bag): number { return (bag.exploration?.starRepeats ?? 0) * STAR_REPEAT_GOLD + EXPLORATION_LOOT.filter(t => bag.exploration?.treasures.includes(t.id)).reduce((n, t) => n + t.gold, 0); }
export function treasureMaterials(bag: Bag): Partial<Record<ItemId, number>> {
    const items: Partial<Record<ItemId, number>> = {};
    for (const t of EXPLORATION_LOOT)
        if (bag.exploration?.treasures.includes(t.id))
            for (const [key, n] of Object.entries(t.items)) {
                const k = key as ItemId;
                items[k] = (items[k] ?? 0) + n;
            }
    const repeats = bag.exploration?.starRepeats ?? 0;
    if (repeats) {
        items.prismChip = (items.prismChip ?? 0) + repeats * 2;
        items.rune = (items.rune ?? 0) + repeats;
    }
    return items;
}
