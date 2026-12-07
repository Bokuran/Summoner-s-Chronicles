import { armorMastery } from './beastTalents.ts';
import type { Bag, ItemId } from './inventory.ts';
import { beastLevelProgress, type Progress, type BeastId, type Beast } from './battle.ts';
import { CITY_FORGE, cityNpcs, type Point, type Zone } from './world.ts';
export const FORGE = CITY_FORGE;
export const FORGE_RANGE = 2.8;
export const SLOT_NAMES = { weapon: 'Оружие', armor: 'Броня', crystal: 'Кристалл', accessory: 'Аксессуар' } as const;
export type Slot = keyof typeof SLOT_NAMES;
export const RECIPES = {
    claws: { name: 'Медные когти', slot: 'weapon', cost: { wood: 2, ore: 1 }, attack: 4, defense: 0, icon: '⚔' },
    armor: { name: 'Медный панцирь', slot: 'armor', cost: { wood: 2, ore: 2 }, attack: 0, defense: 3, icon: '⛨' },
    crystal: { name: 'Лесной кристалл', slot: 'crystal', cost: { ore: 1, mossEssence: 1 }, attack: 3, defense: 0, icon: '◆' },
    charm: { name: 'Огненный оберег', slot: 'accessory', cost: { wood: 2, herb: 2, fireEssence: 1 }, attack: 1, defense: 2, icon: '✦' },
    fang: { name: 'Серебряные клыки', slot: 'weapon', cost: { wood: 2, ore: 3 }, attack: 6, defense: 0, icon: '⚔' },
    hammer: { name: 'Рунный молот', slot: 'weapon', cost: { wood: 3, ore: 5 }, attack: 9, defense: 0, icon: '⚒' },
    mail: { name: 'Усиленная кольчуга', slot: 'armor', cost: { wood: 2, ore: 4 }, attack: 0, defense: 6, icon: '⛨' },
    prism: { name: 'Лунная призма', slot: 'crystal', cost: { ore: 2, herb: 3 }, attack: 5, defense: 1, icon: '◆' },
    pendant: { name: 'Серебряный амулет', slot: 'accessory', cost: { wood: 2, ore: 2, herb: 2 }, attack: 2, defense: 4, icon: '✦' },
    runeblade: { name: 'Руническое лезвие', slot: 'weapon', cost: { silver: 3, rune: 2, wood: 2 }, attack: 11, defense: 0, icon: '⚔' },
    runeguard: { name: 'Рунный доспех', slot: 'armor', cost: { silver: 4, rune: 1, ore: 2 }, attack: 0, defense: 9, icon: '⛨' },
    starcore: { name: 'Звёздное ядро', slot: 'crystal', cost: { rune: 3, ore: 2 }, attack: 6, defense: 2, icon: '◆' },
    oathring: { name: 'Печать странника', slot: 'accessory', cost: { silver: 2, rune: 1, herb: 2 }, attack: 3, defense: 5, icon: '✦' },
    facetTalon: { name: 'Гранёные когти', slot: 'weapon', cost: { prismChip: 3, veinOre: 2, echoAmber: 1 }, attack: 8, defense: 0, icon: '⚔' },
    echoLamellar: { name: 'Сланцевый ламелляр', slot: 'armor', cost: { veinOre: 3, echoReed: 2, echoAmber: 1 }, attack: 0, defense: 7, icon: '⛨' },
    sunFocus: { name: 'Фокус рассвета', slot: 'crystal', cost: { rune: 2, prismChip: 3, echoAmber: 1 }, attack: 5, defense: 1, icon: '◆' },
    bastionPlate: { name: 'Панцирь бастиона', slot: 'armor', cost: { veinOre: 4, silver: 2, echoAmber: 1 }, attack: 0, defense: 7, icon: '⛨' },
    windSignet: { name: 'Печать вольного ветра', slot: 'accessory', cost: { riverPearl: 2, echoReed: 3, rune: 1 }, attack: 2, defense: 3, icon: '✦' },
    chorusSeal: { name: 'Печать хора', slot: 'accessory', cost: { rune: 3, echoAmber: 3, riverPearl: 2 }, attack: 3, defense: 4, icon: '✦' },
    resonanceHeart: { name: 'Сердце резонатора', slot: 'crystal', cost: { prismChip: 4, veinOre: 3, echoAmber: 2 }, attack: 6, defense: 2, icon: '◆' },
    lensPrism: { name: 'Призма ручья', slot: 'crystal', cost: { prismChip: 2, echoReed: 2, riverPearl: 1 }, attack: 5, defense: 2, icon: '◆' },
} as const satisfies Record<string, {
    name: string;
    slot: Slot;
    cost: Partial<Record<ItemId, number>>;
    attack: number;
    defense: number;
    icon: string;
}>;
export type RecipeId = keyof typeof RECIPES;
const GEAR_LEVEL: Record<RecipeId, number> = {
    claws: 1, armor: 1, crystal: 1, charm: 1, fang: 8, mail: 10, prism: 12, pendant: 15,
    hammer: 20, runeblade: 26, runeguard: 30, starcore: 38, oathring: 41, lensPrism: 46,
    facetTalon: 50, echoLamellar: 55, windSignet: 62, sunFocus: 68, bastionPlate: 75,
    resonanceHeart: 82, chorusSeal: 91,
};
export const gearRequiredLevel = (id: GearId): number => GEAR_LEVEL[gearBaseId(id)];
export type GearOwnerContext = Progress | readonly string[];
export function canWearGear(context: GearOwnerContext, beast: BeastId, gear: GearId): boolean {
    const progress: Progress = 'cards' in context ? context : { cards: [...context], defeated: [], xp: 0, beastXp: {} };
    return progress.cards.includes(beast) && beastLevelProgress(beast, progress).level >= gearRequiredLevel(gear);
}
export function eligibleLoadout(level: number, loadout: Loadout = {}): Loadout {
    return Object.fromEntries(Object.entries(loadout).filter(([, gear]) => gearRequiredLevel(gear) <= level));
}
// The first copy keeps its historical ID. Further copies are distinct inventory objects.
export type GearId = RecipeId | `${RecipeId}:${number}`;
export function gearBaseId(id: GearId): RecipeId { return id.split(':')[0] as RecipeId; }
export function validGearId(id: unknown): id is GearId { return typeof id === 'string' && Object.hasOwn(RECIPES, id.split(':')[0]) && (/^[a-zA-Z]+$/.test(id) || /^[a-zA-Z]+:[1-9]\d*$/.test(id) && Number.isSafeInteger(Number(id.split(':')[1])) && Number(id.split(':')[1]) >= 2); }
export function gearRecipe(id: GearId) { return RECIPES[gearBaseId(id)]; }
export function gearCopies(bag: Bag, id: GearId): GearId[] { return bag.crafted.filter(g => gearBaseId(g) === gearBaseId(id)); }
export function recipeCount(bag: Bag): number { return new Set(craftHistory(bag).map(gearBaseId)).size; }
export function craftHistory(bag: Bag): GearId[] { return [...bag.crafted, ...Object.keys(bag.salvaged ?? {}) as GearId[]]; }
export function nextGearId(bag: Bag, id: GearId): GearId { const base = gearBaseId(id), count = craftHistory(bag).filter(g => gearBaseId(g) === base).length; return count === 0 ? base : `${base}:${count + 1}`; }
export function baseLoadout(loadout: Loadout): Loadout { return Object.fromEntries(Object.entries(loadout).map(([slot, id]) => [slot, gearBaseId(id)])); }
export const GEAR_CATEGORIES = ['weapon', 'armor', 'crystal', 'accessory'] as const satisfies readonly Slot[];
export type GearCategory = 'all' | Slot;
export const GEAR_CATEGORY_NAMES: Record<GearCategory, string> = { all: 'Все', weapon: 'Оружие', armor: 'Броня', crystal: 'Кристаллы', accessory: 'Аксессуары' };
export function gearByCategory(ids: readonly GearId[], category: GearCategory): GearId[] { return ids.filter(id => category === 'all' || gearRecipe(id).slot === category); }
export const WEAPON_SKILLS = {
    claws: { name: 'Медный рассекатель', cost: 2, cd: 2, power: 1.8, guard: false },
    fang: { name: 'Серебряный выпад', cost: 1, cd: 1, power: 1.35, guard: false },
    hammer: { name: 'Рунное сокрушение', cost: 3, cd: 3, power: 2.3, guard: false },
    runeblade: { name: 'Рунный разрез', cost: 2, cd: 2, power: 2.0, guard: false },
    facetTalon: { name: 'Каскад граней', cost: 2, cd: 1, power: 1.65, guard: false },
} as const;
export function weaponSkill(loadout?: Loadout) { const id = loadout?.weapon && gearBaseId(loadout.weapon); return id && Object.prototype.hasOwnProperty.call(WEAPON_SKILLS, id) ? WEAPON_SKILLS[id as keyof typeof WEAPON_SKILLS] : undefined; }
// Tactical effects are separate from physical base damage and stable equipment IDs.
export type WeaponTactic = {
    description: string;
    bleed?: number;
    pierce?: number;
    execute?: number;
    exploit?: number;
    slow?: number;
};
const WEAPON_TACTICS: Record<keyof typeof WEAPON_SKILLS, WeaponTactic> = {
    claws: { bleed: 2, description: 'Кровотечение на 2 действия цели.' },
    fang: { execute: .25, description: '+25% урона при HP цели ≤30%.' },
    hammer: { pierce: .40, description: 'Обходит 40% щита.' },
    runeblade: { exploit: .20, description: '+20% урона по уязвимой цели.' },
    facetTalon: { slow: 2, description: 'Замедляет цель на 25% на 2 следующих раунда.' },
};
export function weaponTactic(loadout?: Loadout): WeaponTactic | undefined { const id = loadout?.weapon && gearBaseId(loadout.weapon); return id && Object.hasOwn(WEAPON_TACTICS, id) ? WEAPON_TACTICS[id as keyof typeof WEAPON_TACTICS] : undefined; }
export type GearUpgrades = Partial<Record<GearId, number>>;
export const MAX_GEAR_UPGRADE = 2;
export const GEAR_RARITIES = ['Обычный', 'Необычный', 'Редкий', 'Эпический', 'Легендарный', 'Мифический'] as const;
const gearTier: Record<RecipeId, number> = { claws: 0, armor: 0, crystal: 1, charm: 1, fang: 1, hammer: 2, mail: 2, prism: 2, pendant: 2, runeblade: 3, runeguard: 3, starcore: 3, oathring: 3, facetTalon: 3, echoLamellar: 3, lensPrism: 3, sunFocus: 3, bastionPlate: 3, windSignet: 3, chorusSeal: 3, resonanceHeart: 3 };
export function gearRarity(id: GearId, upgrades: GearUpgrades = {}) { return GEAR_RARITIES[Math.min(5, gearTier[gearBaseId(id)] + (upgrades[id] ?? 0))]; }
export function gearStats(id: GearId, upgrades: GearUpgrades = {}) { const r = gearRecipe(id), n = upgrades[id] ?? 0; return { attack: r.attack + (r.attack ? 2 * n : 0), defense: r.defense + (r.defense ? 2 * n : 0) }; }
export function gearUpgradeCost(id: GearId, level: number): Partial<Record<ItemId, number>> {
    id = gearBaseId(id);
    if (id === 'sunFocus' || id === 'bastionPlate' || id === 'windSignet' || id === 'chorusSeal' || id === 'resonanceHeart')
        return level === 1 ? { prismChip: 2, veinOre: 2 } : { rune: 2, echoAmber: 2 };
    if (id === 'facetTalon')
        return level === 1 ? { prismChip: 2, echoAmber: 1 } : { veinOre: 3, echoAmber: 2 };
    if (id === 'echoLamellar')
        return level === 1 ? { echoReed: 2, echoAmber: 1 } : { veinOre: 2, echoAmber: 2 };
    if (id === 'lensPrism')
        return level === 1 ? { prismChip: 2, riverPearl: 1 } : { echoReed: 3, riverPearl: 2 };
    const trophy = gearRecipe(id).slot === 'weapon' || gearRecipe(id).slot === 'accessory' ? 'fireEssence' : 'mossEssence';
    return level === 1 ? { ore: 2, [trophy]: 1 } : { silver: 2, rune: 1, [trophy]: 2 };
}
export function canUpgrade(bag: Bag, id: GearId): boolean { const level = (bag.gearUpgrades?.[id] ?? 0) + 1; return bag.crafted.includes(id) && level <= MAX_GEAR_UPGRADE && Object.entries(gearUpgradeCost(id, level)).every(([k, n]) => (bag.items[k as ItemId] ?? 0) >= n); }
export function upgradeGear(bag: Bag, id: GearId, pos: Point, zone: Zone = 'city'): Bag {
    if (!atForge(pos, zone) || !canUpgrade(bag, id))
        return bag;
    const level = (bag.gearUpgrades?.[id] ?? 0) + 1, items = { ...bag.items };
    for (const [k, n] of Object.entries(gearUpgradeCost(id, level))) {
        const key = k as ItemId;
        const remaining = (items[key] ?? 0) - n;
        if (remaining)
            items[key] = remaining;
        else
            delete items[key];
    }
    return { ...bag, items, gearUpgrades: { ...bag.gearUpgrades, [id]: level } };
}
export function gearName(id: GearId, upgrades: GearUpgrades = {}) { return gearRecipe(id).name + ((upgrades[id] ?? 0) > 0 ? ` +${upgrades[id]}` : '') + (id.includes(':') ? ` №${id.split(':')[1]}` : ''); }
export type Loadout = Partial<Record<Slot, GearId>>;
export type Equipment = Partial<Record<BeastId, Loadout>>;
export function atForge(pos: Point, zone: Zone = 'city'): boolean { const forge = cityNpcs(zone).find(n => n.id === 'smith'); return zone === 'city' && !!forge && Math.hypot(pos.x - forge.x, pos.z - forge.z) <= FORGE_RANGE; }
export function canCraft(bag: Bag, id: GearId): boolean { const recipe = RECIPES[gearBaseId(id)]; return validGearId(id) && id === gearBaseId(id) && !!recipe && Object.entries(recipe.cost).every(([key, count]) => (bag.items[key as ItemId] ?? 0) >= count); }
export function craft(bag: Bag, id: GearId, pos: Point, zone: Zone = 'city'): Bag {
    if (!atForge(pos, zone) || !canCraft(bag, id))
        return bag;
    const items = { ...bag.items };
    for (const [key, count] of Object.entries(gearRecipe(id).cost)) {
        const k = key as ItemId;
        const remaining = (items[k] ?? 0) - count;
        if (remaining)
            items[k] = remaining;
        else
            delete items[k];
    }
    const instance = nextGearId(bag, id);
    return { ...bag, items, crafted: [...bag.crafted, instance] };
}
export function wearer(equipment: Equipment, id: GearId): BeastId | undefined { return (Object.keys(equipment) as BeastId[]).find(beast => Object.values(equipment[beast] ?? {}).includes(id)); }
// Disassembly returns half of original material cost, rounded down, never tempering materials.
export function salvageYield(id: GearId): Partial<Record<ItemId, number>> { return Object.fromEntries(Object.entries(gearRecipe(id).cost).filter(([, n]) => n >= 2).map(([k, n]) => [k, Math.floor(n / 2)])); }
export function canSalvage(bag: Bag, id: GearId): boolean { return bag.crafted.includes(id) && !wearer(bag.equipment, id); }
export function salvageGear(bag: Bag, id: GearId, pos: Point, zone: Zone = 'city', inBattle = false): Bag {
    if (inBattle || !atForge(pos, zone) || !canSalvage(bag, id))
        return bag;
    const items = { ...bag.items }, rank = bag.gearUpgrades?.[id] ?? 0;
    for (const [k, n] of Object.entries(salvageYield(id))) {
        const key = k as ItemId;
        items[key] = (items[key] ?? 0) + n;
    }
    const next = { ...bag, items, crafted: bag.crafted.filter(g => g !== id), salvaged: { ...bag.salvaged, [id]: rank } };
    if (bag.gearUpgrades) {
        next.gearUpgrades = { ...bag.gearUpgrades };
        delete next.gearUpgrades[id];
    }
    return next;
}
export function equip(bag: Bag, beast: BeastId, id: GearId, context: GearOwnerContext): Bag {
    if (!canWearGear(context, beast, id) || !bag.crafted.includes(id) || wearer(bag.equipment, id))
        return bag;
    const slot = gearRecipe(id).slot;
    return { ...bag, equipment: { ...bag.equipment, [beast]: { ...bag.equipment[beast], [slot]: id } } };
}
export function unequip(bag: Bag, beast: BeastId, slot: Slot): Bag {
    if (!bag.equipment[beast]?.[slot])
        return bag;
    const next = { ...bag.equipment[beast] };
    delete next[slot];
    return { ...bag, equipment: { ...bag.equipment, [beast]: next } };
}
// New items only: legacy loadouts keep exactly the same statistics.
export const GEAR_AFFINITIES = {
    sunFocus: { path: 'power', stat: 'attack', description: '+1 АТК за каждый ранг таланта «Мощь».' },
    bastionPlate: { path: 'resilience', stat: 'defense', description: '+1 ЗАЩ за каждый ранг таланта «Стойкость».' },
    windSignet: { path: 'tempo', stat: 'speed', description: '+1 SPD за каждый ранг таланта «Темп».' },
} as const;
export function gearAffinity(id: GearId) { id = gearBaseId(id); return Object.hasOwn(GEAR_AFFINITIES, id) ? GEAR_AFFINITIES[id as keyof typeof GEAR_AFFINITIES] : undefined; }
export const GEAR_SETS = [
    { name: 'Хор кристаллов', pieces: ['chorusSeal', 'echoLamellar'], attack: 0, defense: 4, speed: 0, description: '2 предмета: +4 защиты.' },
    { name: 'Резонанс граней', pieces: ['resonanceHeart', 'facetTalon'], attack: 4, defense: 0, speed: 3, description: '2 предмета: +4 атаки и +3 скорости.' },
] as const;
export function gearSet(id: GearId) { return GEAR_SETS.find(s => (s.pieces as readonly string[]).includes(gearBaseId(id))); }
export function activeGearSets(loadout: Loadout) { const ids = Object.values(loadout).map(gearBaseId); return GEAR_SETS.filter(s => s.pieces.every(p => ids.includes(p))); }
export function withGear(beast: Beast, loadout: Loadout = {}, upgrades: GearUpgrades = {}): Beast {
    let attack = beast.attack, defense = beast.defense, speed = beast.speed;
    for (const id of Object.values(loadout)) {
        const gear = gearStats(id, upgrades);
        attack += gear.attack;
        defense += gear.defense;
        const affinity = gearAffinity(id);
        if (affinity) {
            const n = beast.talentRanks?.[affinity.path] ?? 0;
            if (affinity.stat === 'attack')
                attack += n;
            else if (affinity.stat === 'defense')
                defense += n;
            else
                speed += n;
        }
    }
    for (const set of activeGearSets(loadout)) {
        attack += set.attack;
        defense += set.defense;
        speed += set.speed;
    }
    return { ...beast, attack, speed, defense: defense + armorMastery(beast, !!loadout.armor) };
}
