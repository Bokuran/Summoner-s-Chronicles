import { beastRole, type CombatRole } from './combatRoles.ts';
import { canWearGear, type GearOwnerContext } from './equipment.ts';
import { BEASTS, scaledBeast, type BeastId, type Element, type Progress } from './battle.ts';
import { equip, unequip, wearer, gearRecipe, type GearId, type Slot } from './equipment.ts';
import type { Bag } from './inventory.ts';
export const RARITIES = ['Обычный', 'Необычный', 'Редкий', 'Эпический', 'Легендарный', 'Мифический'] as const;
export type CollectionFilter = {
    element: Element | 'all';
    rarity: string;
    role?: CombatRole | 'all';
    teamOnly: boolean;
    query: string;
    sort: 'collection' | 'level' | 'name';
};
export function filterCollection(progress: Progress, team: readonly BeastId[], f: CollectionFilter): BeastId[] {
    const query = f.query.trim().toLocaleLowerCase('ru');
    const ids = (progress.cards as BeastId[]).filter(id => { const b = BEASTS[id]; return (f.element === 'all' || b.element === f.element) && (f.rarity === 'all' || b.rarity === f.rarity) && (!f.role || f.role === 'all' || beastRole(id) === f.role) && (!f.teamOnly || team.includes(id)) && b.name.toLocaleLowerCase('ru').includes(query); });
    return f.sort === 'level' ? ids.sort((a, b) => scaledBeast(b, progress).level - scaledBeast(a, progress).level) : f.sort === 'name' ? ids.sort((a, b) => BEASTS[a].name.localeCompare(BEASTS[b].name, 'ru')) : ids;
}
export function changeCollectionGear(bag: Bag, cards: GearOwnerContext, beast: BeastId, id: GearId, inBattle: boolean, transfer = false): Bag {
    if (inBattle || !canWearGear(cards, beast, id) || !bag.crafted.includes(id))
        return bag;
    const owner = wearer(bag.equipment, id);
    if (owner === beast || owner && !transfer)
        return bag;
    return equip(owner ? unequip(bag, owner, gearRecipe(id).slot) : bag, beast, id, cards);
}
export function removeCollectionGear(bag: Bag, cards: readonly string[], beast: BeastId, slot: Slot, inBattle: boolean): Bag { return inBattle || !cards.includes(beast) ? bag : unequip(bag, beast, slot); }
