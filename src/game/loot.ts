import { changeGold } from './wallet.ts';
import { XP_REWARDS, type Battle, type EnemyId, type Progress } from './battle.ts';
import { rewardTrophy, type Bag, type ItemId } from './inventory.ts';
import { claimTrialVictory, STAR_REPEAT_GOLD, STAR_REPEAT_LIMIT } from './exploration.ts';
import { towerTrial } from './towerTrials.ts';
// One independent material roll per hunt; no extra card roll. Existing materials
// are intentionally used so every trophy is useful to the current economy.
export const LOOT_RULES = {
    sunjackal: { item: 'fireEssence', chance: .65, amount: 2 },
    reedserpent: { item: 'riverPearl', chance: .65, amount: 2 },
    mossstag: { item: 'mossEssence', chance: .65, amount: 2 },
    stormlynx: { item: 'rune', chance: .65, amount: 2 },
    frostgolem: { item: 'prismChip', chance: .65, amount: 2 },
    ashowl: { item: 'fireEssence', chance: .65, amount: 2 },
    runelynx: { item: 'prismChip', chance: .65, amount: 2 },
    auroraowl: { item: 'echoAmber', chance: .65, amount: 2 },
    mistowl: { item: 'echoAmber', chance: .7, amount: 2 },
    amberlynx: { item: 'fireEssence', chance: .7, amount: 2 },
    stargolem: { item: 'prismChip', chance: .7, amount: 2 },
    dawnstag: { item: 'echoAmber', chance: .65, amount: 2 },
    veilram: { item: 'echoAmber', chance: .65, amount: 1 }, glintnewt: { item: 'riverPearl', chance: .65, amount: 1 }, chimeowl: { item: 'echoAmber', chance: .50, amount: 1 }, faultmole: { item: 'echoAmber', chance: .70, amount: 2 },
    moss: { item: 'mossEssence', chance: .55, amount: 1 }, ember: { item: 'fireEssence', chance: .45, amount: 1 },
    spark: { item: 'ore', chance: .50, amount: 1 }, stone: { item: 'ore', chance: .65, amount: 2 }, gale: { item: 'herb', chance: .55, amount: 1 },
    wisp: { item: 'rune', chance: .20, amount: 1 }, sentinel: { item: 'ore', chance: .70, amount: 2 }, fern: { item: 'herb', chance: .70, amount: 2 }, moon: { item: 'silver', chance: .30, amount: 1 },
    obsidian: { item: 'ore', chance: .75, amount: 3 }, storm: { item: 'rune', chance: .35, amount: 1 }, frost: { item: 'silver', chance: .40, amount: 1 }, glacier: { item: 'herb', chance: .75, amount: 3 },
    cinder: { item: 'fireEssence', chance: .60, amount: 1 }, basalt: { item: 'silver', chance: .50, amount: 2 }, thorn: { item: 'mossEssence', chance: .65, amount: 1 }, ray: { item: 'rune', chance: .45, amount: 1 },
    tide: { item: 'silver', chance: .55, amount: 2 }, phoenix: { item: 'fireEssence', chance: .70, amount: 2 }, quartz: { item: 'ore', chance: .80, amount: 4 }, harpy: { item: 'wood', chance: .75, amount: 3 },
    scarab: { item: 'silver', chance: .60, amount: 2 }, leviathan: { item: 'rune', chance: .55, amount: 2 }, eclipse: { item: 'rune', chance: .60, amount: 2 }, iron: { item: 'silver', chance: .70, amount: 2 }, aether: { item: 'rune', chance: .75, amount: 3 },
} as const satisfies Record<EnemyId, {
    item: ItemId;
    chance: number;
    amount: number;
}>;
export type HuntRecord = {
    wins: number;
    repeats: number;
    drops: number;
};
export type HuntLedger = Partial<Record<EnemyId, HuntRecord>>;
export const HUNT_LIMIT = 100000;
export const repeatGold = (id: EnemyId) => Math.max(1, Math.floor(XP_REWARDS[id] / 10));
export function huntGold(ledger: HuntLedger = {}) {
    return (Object.entries(ledger) as [
        EnemyId,
        HuntRecord
    ][]).reduce((sum, [id, r]) => sum + repeatGold(id) * r.repeats, 0);
}
export function huntMaterials(ledger: HuntLedger = {}): Partial<Record<ItemId, number>> {
    const totals: Partial<Record<ItemId, number>> = {};
    for (const [id, r] of Object.entries(ledger) as [
        EnemyId,
        HuntRecord
    ][]) {
        const rule = LOOT_RULES[id];
        if (r.drops)
            totals[rule.item] = (totals[rule.item] ?? 0) + r.drops * rule.amount;
    }
    return totals;
}
export function huntReward(progress: Progress, battle: Battle, bag?: Bag) {
    const id = battle.enemy.id as EnemyId, rule = LOOT_RULES[id], first = !progress.defeated.includes(id), old = bag?.hunts?.[id];
    const trial = towerTrial(battle.enemy.trial);
    if (trial) {
        const earned = battle.status === 'victory' && (!trial.id.startsWith('elite-') || !!bag?.exploration?.treasures.includes('star-crown')) && !bag?.exploration?.treasures.includes(trial.id);
        const repeat = battle.status === 'victory' && trial.id === 'star-crown' && !!bag?.exploration?.treasures.includes(trial.id) && (bag.exploration.starRepeats ?? 0) < STAR_REPEAT_LIMIT;
        if (repeat)
            return { id, first: false, tracked: true, bonus: false, items: { prismChip: 2, rune: 1 } as Partial<Record<ItemId, number>>, gold: STAR_REPEAT_GOLD, xp: 0 };
        return { id, first: true, tracked: false, bonus: false, items: earned ? { ...trial.items } : {} as Partial<Record<ItemId, number>>, gold: earned ? trial.gold : 0, xp: 0 };
    }
    const valid = battle.status === 'victory' && !!rule, tracked = valid && (old?.wins ?? 0) < HUNT_LIMIT;
    // Old in-progress saves have no material roll; deterministic fallback, never reroll on F5.
    const roll = battle.lootRoll ?? .999999;
    const bonus = tracked && !(first && (id === 'moss' || id === 'ember')) && roll >= 0 && roll < rule.chance;
    const items: Partial<Record<ItemId, number>> = {};
    if (valid && first && id === 'moss')
        items.mossEssence = 1;
    if (valid && first && id === 'ember')
        items.fireEssence = 1;
    if (bonus)
        items[rule.item] = (items[rule.item] ?? 0) + rule.amount;
    return { id, first, tracked, bonus, items, gold: valid ? (first ? XP_REWARDS[id] / 2 : tracked ? repeatGold(id) : 0) : 0, xp: valid && first ? XP_REWARDS[id] : 0 };
}
/** Called once by the same committed victory transition as card/XP/respawn. */
export function grantHuntLoot(bag: Bag, progress: Progress, battle: Battle): Bag {
    if (battle.status !== 'victory')
        return bag;
    if (battle.enemy.trial)
        return claimTrialVictory(bag, battle);
    const reward = huntReward(progress, battle, bag), { id } = reward;
    // A duplicated first-victory callback with stale progress must not credit again.
    if (bag.wallet && reward.first && (bag.hunts?.[id]?.wins ?? 0) > 0)
        return bag;
    const base = changeGold(rewardTrophy(bag, id), reward.gold);
    if (!reward.tracked)
        return base;
    const old = bag.hunts?.[id] ?? { wins: 0, repeats: 0, drops: 0 };
    const items = { ...base.items };
    if (reward.bonus) {
        const rule = LOOT_RULES[id];
        items[rule.item] = (items[rule.item] ?? 0) + rule.amount;
    }
    return { ...base, items, hunts: { ...bag.hunts, [id]: { wins: old.wins + 1, repeats: old.repeats + (reward.first ? 0 : 1), drops: old.drops + (reward.bonus ? 1 : 0) } } };
}
