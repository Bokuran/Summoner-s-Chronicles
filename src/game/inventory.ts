import type { AchievementId } from './achievements.ts';
import type { Summoner } from './summoner.ts';
import type { Exploration } from './exploration.ts';
import type { HuntLedger } from './loot.ts';
import type { QuestLedger } from './quests.ts';
import type { Wallet } from './wallet.ts';
import type { Economy } from './economy.ts';
import type { Equipment, GearId, GearUpgrades } from './equipment.ts';
import type { Point, Zone } from './world.ts';
export const ITEMS = {
    wood: { name: 'Древесина', icon: '▰', color: '#c89c72', description: 'Основа рукоятей и лёгкого снаряжения.', category: 'Материалы' },
    ore: { name: 'Медная руда', icon: '◆', color: '#e5a678', description: 'Сырьё для будущих кузнечных рецептов.', category: 'Материалы' },
    herb: { name: 'Лунная трава', icon: '✿', color: '#a5dc9b', description: 'Основа будущих лечебных составов.', category: 'Материалы' },
    silver: { name: 'Серебряный слиток', icon: '▰', color: '#c4e3ef', description: 'Материал для прочной экипировки. Продаётся в лавке и встречается в лесных тайниках.', category: 'Материалы' },
    rune: { name: 'Рунический осколок', icon: '◆', color: '#c4a4ff', description: 'Магический материал из лесных руин и торговых лавок.', category: 'Материалы' },
    mossEssence: { name: 'Лесная эссенция', icon: '✦', color: '#b5e5a0', description: 'Трофей зверей природы. Стихийный материал.', category: 'Трофеи' },
    fireEssence: { name: 'Огненная эссенция', icon: '✦', color: '#f5a46f', description: 'Трофей огненных зверей. Стихийный материал.', category: 'Трофеи' },
    prismChip: { name: 'Призматическая крошка', icon: '◆', color: '#75dce5', description: 'Сколы жил Кристальной долины для когтей и призм.', category: 'Материалы' },
    echoReed: { name: 'Эховый тростник', icon: '✿', color: '#afda89', description: 'Гибкое волокно для доспехов и креплений.', category: 'Материалы' },
    veinOre: { name: 'Синяя жильная руда', icon: '◆', color: '#82a5d6', description: 'Руда со сланцевых склонов, прочная после обжига.', category: 'Материалы' },
    riverPearl: { name: 'Речная жемчужина', icon: '●', color: '#d7f2ec', description: 'Трофей Стеклянного тритона. Удерживает преломлённую энергию.', category: 'Трофеи' },
    echoAmber: { name: 'Эховый янтарь', icon: '◆', color: '#f6b172', description: 'Трофей зверей Кристальной долины. Укрепляет слои экипировки.', category: 'Трофеи' },
} as const;
export type ItemId = keyof typeof ITEMS;
export type ResourceKind = 'wood' | 'ore' | 'herb' | 'silver' | 'rune' | 'prismChip' | 'echoReed' | 'veinOre';
export const RESOURCES = [
    { id: 'wood-1', kind: 'wood', name: 'Упавшие ветви', x: -5, z: 5, amount: 3 },
    { id: 'wood-2', kind: 'wood', name: 'Упавшие ветви', x: -10, z: -11, amount: 3 },
    { id: 'ore-1', kind: 'ore', name: 'Медная жила', x: 7, z: 4, amount: 2 },
    { id: 'ore-2', kind: 'ore', name: 'Медная жила', x: 13, z: -12, amount: 2 },
    { id: 'herb-1', kind: 'herb', name: 'Лунная трава', x: -4, z: -6, amount: 2 },
    { id: 'herb-2', kind: 'herb', name: 'Лунная трава', x: 5, z: -11, amount: 2 },
] as const;
export const FOREST_RESOURCES = [
    { id: 'forest-wood-1', kind: 'wood', name: 'Сухие ветви', x: -13, z: -5, amount: 4 },
    { id: 'forest-wood-2', kind: 'wood', name: 'Сухие ветви', x: -10, z: 16, amount: 4 },
    { id: 'forest-ore-1', kind: 'ore', name: 'Медная жила', x: 13, z: -17, amount: 3 },
    { id: 'forest-ore-2', kind: 'ore', name: 'Медная жила', x: 19, z: -10, amount: 3 },
    { id: 'forest-herb-1', kind: 'herb', name: 'Лунная трава', x: 3, z: 17, amount: 3 },
    { id: 'forest-herb-2', kind: 'herb', name: 'Лунная трава', x: 15, z: 14, amount: 3 },
] as const;
export const RARE_FOREST_RESOURCES = [
    { id: 'forest-silver-1', kind: 'silver', name: 'Серебряный тайник', x: -17, z: -16, amount: 2 },
    { id: 'forest-silver-2', kind: 'silver', name: 'Серебряный тайник', x: -20, z: 14, amount: 2 },
    { id: 'forest-rune-1', kind: 'rune', name: 'Осколки древней печати', x: 7, z: -13, amount: 2 },
    { id: 'forest-rune-2', kind: 'rune', name: 'Осколки древней печати', x: 22, z: -17, amount: 2 },
] as const;
export const VALLEY_RESOURCES = [
    { id: 'valley-prism-west', kind: 'prismChip', name: 'Бирюзовая жила', x: -16, z: -4, amount: 2 },
    { id: 'valley-prism-ridge', kind: 'prismChip', name: 'Кристальная гряда', x: 4, z: -6, amount: 2 },
    { id: 'valley-prism-east', kind: 'prismChip', name: 'Осколки призмы', x: 15, z: 3, amount: 2 },
    { id: 'valley-reed-west', kind: 'echoReed', name: 'Эховый тростник у ручья', x: -13, z: 3, amount: 2 },
    { id: 'valley-reed-bank', kind: 'echoReed', name: 'Эховый тростник на берегу', x: -4, z: -3, amount: 2 },
    { id: 'valley-ore-south', kind: 'veinOre', name: 'Синяя осыпь', x: 5, z: 13, amount: 2 },
    { id: 'valley-ore-east', kind: 'veinOre', name: 'Жила под скалой', x: 19, z: -4, amount: 2 },
] as const;
export const GROVE_RESOURCES = [
    { id: 'grove-herb', kind: 'herb', name: 'Золотая лунная трава', x: -14, z: -5, amount: 4 },
    { id: 'grove-wood', kind: 'wood', name: 'Ветви златолесья', x: -10, z: 13, amount: 5 },
    { id: 'grove-reed', kind: 'echoReed', name: 'Тростник у древней арки', x: 7, z: -15, amount: 3 },
    { id: 'grove-rune', kind: 'rune', name: 'Осколки солнечного алтаря', x: 17, z: 5, amount: 3 },
] as const;
export const RIDGE_RESOURCES = [
    { id: 'ridge-prism', kind: 'prismChip', name: 'Сумеречная призма', x: -15, z: -4, amount: 3 },
    { id: 'ridge-ore', kind: 'veinOre', name: 'Глубокая синяя жила', x: 8, z: 9, amount: 4 },
    { id: 'ridge-silver', kind: 'silver', name: 'Серебряная осыпь', x: -5, z: -12, amount: 3 },
    { id: 'ridge-rune', kind: 'rune', name: 'Осколки звёздной печати', x: 20, z: -4, amount: 3 },
] as const;
export const ALL_RESOURCES = [...RESOURCES, ...FOREST_RESOURCES, ...RARE_FOREST_RESOURCES, ...VALLEY_RESOURCES, ...GROVE_RESOURCES, ...RIDGE_RESOURCES] as const;
export type Resource = typeof ALL_RESOURCES[number];
export const resourcesFor = (zone: Zone): readonly Resource[] => zone === 'forest' ? [...FOREST_RESOURCES, ...RARE_FOREST_RESOURCES] : zone === 'clearing' ? RESOURCES : zone === 'valley' ? VALLEY_RESOURCES : zone === 'grove' ? GROVE_RESOURCES : zone === 'ridge' ? RIDGE_RESOURCES : [];
export const gatheredInZone = (zone: Zone, gathered: readonly string[]) => resourcesFor(zone).filter(r => gathered.includes(r.id)).length;
export const GATHER_RANGE = 2.15;
export type Bag = {
    items: Partial<Record<ItemId, number>>;
    gathered: string[];
    rewarded: string[];
    crafted: GearId[];
    salvaged?: GearUpgrades;
    equipment: Equipment;
    economy?: Economy;
    wallet?: Wallet;
    quests?: QuestLedger;
    storyStep?: number;
    npcTips?: string[];
    hunts?: HuntLedger;
    resourceHarvests?: ResourceHarvests;
    gearUpgrades?: GearUpgrades;
    exploration?: Exploration;
    summoner?: Summoner;
    achievementTitle?: AchievementId;
};
export function emptyBag(): Bag { return { items: {}, gathered: [], rewarded: [], crafted: [], equipment: {} }; }
export function nearestResource(pos: Point, gathered: readonly string[], zone: Zone = 'clearing'): Resource | null {
    let nearest: Resource | null = null, distance = GATHER_RANGE;
    for (const resource of resourcesFor(zone)) {
        const d = Math.hypot(pos.x - resource.x, pos.z - resource.z);
        if (!gathered.includes(resource.id) && d <= distance) {
            nearest = resource;
            distance = d;
        }
    }
    return nearest;
}
function add(bag: Bag, id: ItemId, amount: number): Bag { return { ...bag, items: { ...bag.items, [id]: (bag.items[id] ?? 0) + amount } }; }
export function gather(bag: Bag, id: string, pos: Point, zone: Zone = 'clearing'): Bag {
    const node = resourcesFor(zone).find(r => r.id === id);
    if (!node || bag.gathered.includes(id) || !(Math.hypot(pos.x - node.x, pos.z - node.z) <= GATHER_RANGE))
        return bag;
    return { ...add(bag, node.kind, node.amount), gathered: [...bag.gathered, id] };
}
export function rewardTrophy(bag: Bag, enemy: string): Bag {
    const item: ItemId | null = enemy === 'moss' ? 'mossEssence' : enemy === 'ember' ? 'fireEssence' : null;
    if (!item || bag.rewarded.includes(enemy))
        return bag;
    return { ...add(bag, item, 1), rewarded: [...bag.rewarded, enemy] };
}
export function itemCount(bag: Bag): number { return Object.values(bag.items).reduce((sum, n) => sum + (n ?? 0), 0); }
// The permanent gathered list is quest history, not current availability.
export const RESOURCE_RESPAWN_SECONDS: Record<ResourceKind, number> = { wood: 90, ore: 150, herb: 60, silver: 300, rune: 480, prismChip: 120, echoReed: 90, veinOre: 180 };
export const RESOURCE_HARVEST_LIMIT = 100000;
export type ResourceHarvests = Partial<Record<Resource['id'], {
    count: number;
    readyAt: number;
}>>;
export function resourceRemaining(bag: Bag, node: Resource, now: number): number {
    return Math.max(0, Math.ceil(((bag.resourceHarvests?.[node.id]?.readyAt ?? 0) - now) / 1000));
}
export function depletedResources(bag: Bag, now: number): string[] { return ALL_RESOURCES.filter(r => resourceRemaining(bag, r, now) > 0).map(r => r.id); }
export function gatherRenewable(bag: Bag, id: string, pos: Point, zone: Zone, now: number): Bag {
    const node = resourcesFor(zone).find(r => r.id === id);
    if (!node || !Number.isSafeInteger(now) || now < 0 || now > Number.MAX_SAFE_INTEGER - 480000 || !(Math.hypot(pos.x - node.x, pos.z - node.z) <= GATHER_RANGE) || resourceRemaining(bag, node, now) > 0)
        return bag;
    const count = bag.resourceHarvests?.[node.id]?.count ?? (bag.gathered.includes(id) ? 1 : 0);
    if (count >= RESOURCE_HARVEST_LIMIT)
        return bag;
    const next = add(bag, node.kind, node.amount);
    return { ...next, gathered: bag.gathered.includes(id) ? bag.gathered : [...bag.gathered, id], resourceHarvests: { ...bag.resourceHarvests, [node.id]: { count: count + 1, readyAt: now + RESOURCE_RESPAWN_SECONDS[node.kind] * 1000 } } };
}
