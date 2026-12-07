import { BEASTS, SQUAD_LIMIT, normalizeSquad, replaceSquadMember, scaledBeast, currentHp, type BeastId, type Progress, type Health, type Battle } from './battle.ts';
import { beastRole } from './combatRoles.ts';
import { withGear } from './equipment.ts';
import type { Bag } from './inventory.ts';
// One atomic operation for both pointer and keyboard assignment. Never move a member into an empty slot.
export function assignSquadSlot(team: BeastId[], slot: number, id: BeastId, cards: readonly string[], inBattle: boolean): BeastId[] {
    if (inBattle || !Number.isInteger(slot) || slot < 0 || slot >= SQUAD_LIMIT || !cards.includes(id) || !Object.hasOwn(BEASTS, id))
        return team;
    const roster = normalizeSquad(team);
    if (slot > roster.length)
        return team;
    const from = roster.indexOf(id);
    if (from === slot)
        return team;
    if (from >= 0) {
        if (slot >= roster.length)
            return team;
        [roster[from], roster[slot]] = [roster[slot], roster[from]];
        return roster;
    }
    return replaceSquadMember(roster, slot, id, cards);
}
// Totals are literal displayed stats, not an invented combat-power score.
export function squadOverview(team: readonly BeastId[], progress: Progress, health: Health, bag: Bag, battle: Battle | null = null) {
    const members = normalizeSquad(team).filter(id => progress.cards.includes(id)).map(id => {
        const beast = withGear(scaledBeast(id, progress), bag.equipment[id], bag.gearUpgrades);
        const hp = battle?.team.find(f => f.id === id)?.hp ?? currentHp(id, progress, health);
        return { id, beast, hp, role: beastRole(id) };
    });
    const totals = members.reduce((t, m) => ({ hp: t.hp + m.hp, maxHp: t.maxHp + m.beast.hp, attack: t.attack + m.beast.attack, defense: t.defense + m.beast.defense, ready: t.ready + Number(m.hp > 0) }), { hp: 0, maxHp: 0, attack: 0, defense: 0, ready: 0 });
    return { members, totals };
}
// Compare the roster that would actually be saved, not an invented power score.
export function previewSquadAssignment(team: BeastId[], slot: number, id: BeastId, progress: Progress, health: Health, bag: Bag, battle: Battle | null = null) {
    const next = assignSquadSlot(team, slot, id, progress.cards, !!battle);
    if (next === team)
        return null;
    const before = squadOverview(team, progress, health, bag).totals;
    const after = squadOverview(next, progress, health, bag).totals;
    return { maxHp: after.maxHp - before.maxHp, attack: after.attack - before.attack, defense: after.defense - before.defense, ready: after.ready - before.ready };
}
