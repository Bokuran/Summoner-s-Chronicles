import { beastRole, type CombatRole } from './combatRoles.ts';
import { BEASTS, type BeastId, type EnemyId, type Element, type Progress } from './battle.ts';
import { captureChance, respawnRemaining, respawnSeconds, type Respawns } from './hunting.ts';
import { LOOT_RULES, repeatGold, type HuntLedger } from './loot.ts';
import { regionFor } from './exploration.ts';
import { ECHO_ZONES } from './echoTower.ts';
import { encountersFor, TOWER_ZONES, floorName, floorNumber, type Zone } from './world.ts';
const zones: Zone[] = ['clearing', 'forest', ...TOWER_ZONES, 'valley', 'grove', 'ridge'];
export const BESTIARY_IDS: BeastId[] = ['aqua', ...new Set(zones.flatMap(z => encountersFor(z).map(e => e.id)))];
export const habitat = (id: BeastId): string => {
    if (id === 'aqua')
        return 'Стартовый призыв · Рассветная гавань';
    const zone = zones.find(z => encountersFor(z).some(e => e.id === id));
    const original = zone === 'clearing' ? 'Поляна пробуждения' : zone === 'forest' ? 'Шепчущий лес' : zone === 'valley' ? 'Кристальная долина' : zone === 'grove' || zone === 'ridge' ? '' : zone ? `Башня · этаж ${floorNumber(zone)} · ${floorName(zone)}` : 'Неизвестно';
    return [original, ...(ECHO_ZONES.some(z => encountersFor(z).some(e => e.id === id)) ? ['Башня Эха'] : []), ...(encountersFor('grove').some(e => e.id === id) ? ['Златолесье'] : []), ...(encountersFor('ridge').some(e => e.id === id) ? ['Сумеречный кряж'] : [])].filter(Boolean).join(' · ');
};
export function bestiaryEntry(id: BeastId, progress: Progress, hunts: HuntLedger = {}, respawns: Respawns = {}, now = 0, zone?: Zone) {
    const owned = progress.cards.includes(id), defeated = progress.defeated.includes(id), known = owned || defeated;
    const enemy = id === 'aqua' ? null : id as EnemyId, record = enemy ? hunts[enemy] : undefined;
    // A first win prior to the ledger is confirmed by permanent progression. Older repeats are unknowable.
    const historical = !!enemy && defeated && (!record || record.wins === record.repeats);
    const wins = (record?.wins ?? 0) + (historical ? 1 : 0);
    const beast = BEASTS[id];
    return { id, known, owned, wins, historical, recordedWins: record?.wins ?? 0, repeats: record?.repeats ?? 0, drops: record?.drops ?? 0,
        beast, habitat: habitat(id), cardChance: enemy ? captureChance(beast.rarity) : null, loot: enemy ? LOOT_RULES[enemy] : null,
        firstGuaranteed: enemy === 'moss' || enemy === 'ember', repeatGold: enemy ? repeatGold(enemy) : 0, respawn: enemy ? respawnSeconds(beast.rarity) : 0,
        remaining: enemy ? respawnRemaining(respawns, enemy, now, zone && encountersFor(zone).some(e => e.id === enemy) ? zone : undefined) : 0 };
}
export type BestiaryFilter = {
    query: string;
    state: 'all' | 'known' | 'missing' | 'owned' | 'unknown';
    element: Element | 'all';
    rarity: string;
    role?: CombatRole | 'all';
};
export function filterBestiary(progress: Progress, filter: BestiaryFilter): BeastId[] {
    const query = filter.query.trim().toLocaleLowerCase('ru');
    return BESTIARY_IDS.filter(id => {
        const known = progress.cards.includes(id) || progress.defeated.includes(id), owned = progress.cards.includes(id), b = BEASTS[id];
        if (filter.state === 'known' && !known || filter.state === 'missing' && (!known || owned) || filter.state === 'owned' && !owned || filter.state === 'unknown' && known)
            return false;
        if (!known)
            return !query && filter.element === 'all' && filter.rarity === 'all' && (!filter.role || filter.role === 'all');
        return (!query || b.name.toLocaleLowerCase('ru').includes(query)) && (filter.element === 'all' || filter.element === b.element) && (filter.rarity === 'all' || filter.rarity === b.rarity) && (!filter.role || filter.role === 'all' || beastRole(id) === filter.role);
    });
}
/** Catalog information is read-only and never unlocks a card. */
export const isBestiaryKnown = (id: BeastId, progress: Progress) => progress.cards.includes(id) || progress.defeated.includes(id);
export function bestiaryProgress(progress: Progress) {
    const count = (ids: readonly BeastId[]) => ({ total: ids.length, known: ids.filter(id => isBestiaryKnown(id, progress)).length, owned: ids.filter(id => progress.cards.includes(id)).length });
    const elements = [...new Set(BESTIARY_IDS.map(id => BEASTS[id].element))];
    const rarities = [...new Set(BESTIARY_IDS.map(id => BEASTS[id].rarity))];
    return { ...count(BESTIARY_IDS), elements: elements.map(id => ({ id, ...count(BESTIARY_IDS.filter(beast => BEASTS[beast].element === id)) })), rarities: rarities.map(id => ({ id, ...count(BESTIARY_IDS.filter(beast => BEASTS[beast].rarity === id)) })) };
}
const encounterZones: Zone[] = [...zones, ...ECHO_ZONES];
export function bestiaryLocations(id: BeastId, respawns: Respawns = {}, now = 0) {
    if (id === 'aqua')
        return [];
    return encounterZones.flatMap(zone => encountersFor(zone).filter(e => e.id === id).map(e => ({ zone, level: e.level, remaining: respawnRemaining(respawns, id, now, zone) })));
}
/** Unknown species disclose only a hint in a region already explored. */
export function bestiaryHint(id: BeastId, visited: readonly string[], current: Zone) {
    if (id === 'aqua')
        return [];
    const region = regionFor;
    const locations = bestiaryLocations(id).filter(loc => visited.includes(region(loc.zone)) || region(current) === region(loc.zone));
    return [...new Set(locations.map(loc => region(loc.zone)))];
}
export function bestiaryComparison(progress: Progress, id: BeastId, other: BeastId) {
    if (id === other || !isBestiaryKnown(id, progress) || !isBestiaryKnown(other, progress))
        return null;
    const a = BEASTS[id], b = BEASTS[other];
    return (['hp', 'attack', 'defense', 'speed'] as const).map(key => ({ key, current: a[key], other: b[key], delta: b[key] - a[key] }));
}
