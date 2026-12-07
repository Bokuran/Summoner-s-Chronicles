import { scaledBeast, type BeastId, type Progress } from './battle.ts';
import { changeCollectionGear } from './collection.ts';
import { canWearGear, gearRequiredLevel, gearRecipe, gearName, gearStats, wearer, withGear, weaponSkill, type GearId, type Slot, MAX_GEAR_UPGRADE, activeGearSets } from './equipment.ts';
import type { Bag } from './inventory.ts';
export function gearComparison(bag: Bag, progress: Progress, beast: BeastId, id: GearId) {
    if (!progress.cards.includes(beast) || !bag.crafted.includes(id))
        return null;
    const base = scaledBeast(beast, progress), loadout = bag.equipment[beast] ?? {}, slot = gearRecipe(id).slot, owner = wearer(bag.equipment, id);
    const before = withGear(base, loadout, bag.gearUpgrades), next = { ...loadout, [slot]: id }, after = withGear(base, next, bag.gearUpgrades);
    const delta = { attack: after.attack - before.attack, defense: after.defense - before.defense, speed: after.speed - before.speed };
    const oldSets = activeGearSets(loadout).map(s => s.name), newSets = activeGearSets(next).map(s => s.name);
    const donor = owner && owner !== beast ? (() => { const original = bag.equipment[owner] ?? {}, removed = { ...original }; delete removed[slot]; const a = withGear(scaledBeast(owner, progress), original, bag.gearUpgrades), b = withGear(scaledBeast(owner, progress), removed, bag.gearUpgrades); return { attack: b.attack - a.attack, defense: b.defense - a.defense, speed: b.speed - a.speed }; })() : null;
    return { id, owner, allowed: canWearGear(progress, beast, id), requiredLevel: gearRequiredLevel(id), level: base.level, previous: loadout[slot], delta, donor, addedSets: newSets.filter(s => !oldSets.includes(s)), lostSets: oldSets.filter(s => !newSets.includes(s)), beforeSkill: weaponSkill(loadout)?.name, afterSkill: weaponSkill(next)?.name };
}
export function gearCandidates(bag: Bag, progress: Progress, beast: BeastId, slot: Slot, query: string, freeOnly: boolean, sort: 'default' | 'name' | 'gain') {
    const normalize = (s: string) => s.trim().toLocaleLowerCase('ru').replace(/ё/g, 'е');
    const list = bag.crafted.filter(id => gearRecipe(id).slot === slot && normalize(gearName(id, bag.gearUpgrades)).includes(normalize(query)) && (!freeOnly || !wearer(bag.equipment, id)));
    const gain = (id: GearId) => { const d = gearComparison(bag, progress, beast, id)?.delta; return d ? d.attack + d.defense + d.speed : 0; };
    return list.sort((a, b) => sort === 'name' ? gearName(a, bag.gearUpgrades).localeCompare(gearName(b, bag.gearUpgrades), 'ru') : sort === 'gain' ? gain(b) - gain(a) : 0);
}
// Deliberately recommend only free items for empty slots; never replace a chosen weapon or steal equipment.
export function fillEmptyGear(bag: Bag, progress: Progress, beast: BeastId, locked: boolean): Bag {
    if (locked || !progress.cards.includes(beast))
        return bag;
    let next = bag;
    for (const slot of ['weapon', 'armor', 'crystal', 'accessory'] as const) {
        if (next.equipment[beast]?.[slot])
            continue;
        const candidate = gearCandidates(next, progress, beast, slot, '', true, 'gain').find(id => canWearGear(progress, beast, id));
        if (candidate)
            next = changeCollectionGear(next, progress, beast, candidate, false);
    }
    return next;
}
export function upgradePreview(bag: Bag, id: GearId) {
    const rank = bag.gearUpgrades?.[id] ?? 0;
    if (!bag.crafted.includes(id) || rank >= MAX_GEAR_UPGRADE)
        return null;
    const before = gearStats(id, bag.gearUpgrades), after = gearStats(id, { ...bag.gearUpgrades, [id]: rank + 1 });
    return { before, after };
}
