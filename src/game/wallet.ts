import type { Bag } from './inventory.ts';
import type { Progress, EnemyId } from './battle.ts';
export const ECONOMY_RULES = 1;
export type Wallet = {
    version: 1;
    gold: number;
};
// PREVIEW73 tariffs. Do not edit when live prices or rewards change.
const LEGACY_XP: Readonly<Record<string, number>> = { "mistowl": 510, "amberlynx": 480, "stargolem": 540, "dawnstag": 440, "veilram": 235, "glintnewt": 260, "chimeowl": 300, "faultmole": 335, "sunjackal": 600, "reedserpent": 540, "mossstag": 600, "stormlynx": 620, "frostgolem": 640, "ashowl": 620, "runelynx": 640, "auroraowl": 660, "moss": 40, "ember": 60, "wisp": 70, "sentinel": 90, "spark": 50, "stone": 60, "gale": 60, "fern": 100, "moon": 120, "obsidian": 140, "storm": 160, "frost": 180, "glacier": 200, "cinder": 220, "basalt": 240, "thorn": 260, "ray": 280, "tide": 300, "phoenix": 320, "quartz": 340, "harpy": 360, "scarab": 380, "leviathan": 400, "eclipse": 420, "iron": 440, "aether": 800 };
const LEGACY_QUESTS: Readonly<Record<string, number>> = { "initiation": 25, "supplies": 20, "forge": 20, "forest": 50, "seals": 75, "elements": 45, "arsenal": 40, "forestSupplies": 35, "middleSeals": 100, "upperSeals": 120, "echoSurvey": 35, "echoWatch": 55, "echoChorus": 90, "echoSilence": 160, "echoArchive": 110, "valleyPatrol": 100, "resonanceForge": 120, "dawnHunt": 150, "groveSurvey": 180, "ridgeSurvey": 220, "starCrown": 400, "frontierHunt": 180, "frontierCaches": 100, "frontierPatrol": 240, "frontierMastery": 320, "starRematch": 300, "guardian": 150 };
const LEGACY_STORY = [0, 0, 0, 0, 0, 100];
const LEGACY_TREASURES: Readonly<Record<string, number>> = { "clearing-chest": 12, "clearing-ruin": 8, "forest-chest": 18, "forest-ruin": 12, "tower-runic-cache": 10, "tower-obsidian-cache": 14, "tower-frost-cache": 16, "tower-ember-cache": 18, "tower-thorn-cache": 20, "cistern-cache": 22, "archive-cache": 24, "engine-cache": 26, "eclipse-cache": 28, "sanctum-cache": 32, "echo-garden-cache": 31, "echo-mirror-cache": 34, "echo-resonator-cache": 38, "echo-survey-seal": 14, "valley-shallows-cache": 19, "grove-sun-seal": 45, "grove-wood-cache": 35, "ridge-star-seal": 55, "ridge-miner-cache": 40, "cistern-rune": 0, "archive-rune": 0, "engine-rune": 0, "eclipse-rune": 0, "sanctum-rune": 0, "echo-garden-rune": 0, "echo-mirror-rune": 0, "echo-resonator-rune": 0, "thornwarden": 95, "echo-prism-warden": 58, "echo-canal-warden": 64, "echo-belfry-warden": 70, "echo-strata-warden": 78, "echo-cordis": 155, "echo-garden-warden": 84, "echo-mirror-warden": 91, "echo-resonator-warden": 99, "echo-silent-warden": 110, "echo-noctyl": 260, "star-root": 100, "star-tide": 110, "star-storm": 120, "star-crystal": 130, "star-eclipse": 140, "star-flame": 150, "star-iron": 160, "star-depth": 170, "star-dawn": 180, "star-crown": 260, "elite-grove": 190, "elite-ridge": 220 };
const LEGACY_PRICES = { "wood": { "buy": 6, "sell": 3 }, "ore": { "buy": 10, "sell": 5 }, "herb": { "buy": 4, "sell": 2 }, "silver": { "buy": 18, "sell": 9 }, "rune": { "buy": 28, "sell": 14 }, "echoReed": { "buy": 9, "sell": 4 }, "veinOre": { "buy": 16, "sell": 7 }, "potion": { "buy": 12, "sell": 6 } } as const;
// Some legacy rewards are half a coin (e.g. 235 XP). Preserve them exactly.
export const validGold = (gold: unknown): gold is number => typeof gold === 'number' && gold >= 0 && Number.isSafeInteger(gold * 2);
export function legacyGold(bag: Bag, progress: Progress): number {
    let total = 30 + progress.defeated.reduce((n, id) => n + legacyXp(id) / 2, 0);
    for (const [id, record] of Object.entries(bag.hunts ?? {}))
        total += Math.max(1, Math.floor(legacyXp(id) / 10)) * record.repeats;
    for (const id of bag.quests?.claimed ?? [])
        total += LEGACY_QUESTS[id];
    for (const id of bag.exploration?.treasures ?? [])
        total += LEGACY_TREASURES[id];
    total += (bag.exploration?.starRepeats ?? 0) * 90 + LEGACY_STORY.slice(0, bag.storyStep ?? 0).reduce((a, b) => a + b, 0);
    for (const id of Object.keys(LEGACY_PRICES) as (keyof typeof LEGACY_PRICES)[])
        total += (bag.economy?.sold[id] ?? 0) * LEGACY_PRICES[id].sell - (bag.economy?.bought[id] ?? 0) * LEGACY_PRICES[id].buy;
    return total;
}
export function activateProgressHistory(progress: Progress): Progress {
    if (progress.xpAwards)
        return progress;
    return { ...progress, xpAwards: Object.fromEntries(progress.defeated.map(id => [id, legacyXp(id)])) as Partial<Record<EnemyId, number>> };
}
export function legacyXp(id: string): number {
    const xp = LEGACY_XP[id];
    if (!Object.hasOwn(LEGACY_XP, id) || xp === undefined)
        throw new Error('Unknown legacy XP reward');
    return xp;
}
export function activateWallet(bag: Bag, progress: Progress): Bag {
    if (bag.wallet)
        return bag;
    const gold = legacyGold(bag, progress);
    if (!validGold(gold))
        throw new Error('Invalid legacy gold balance');
    return { ...bag, wallet: { version: ECONOMY_RULES, gold } };
}
// Legacy in-memory fixtures are supported, but live sessions always activate the wallet.
export function changeGold(bag: Bag, amount: number): Bag {
    if (!bag.wallet || amount === 0)
        return bag;
    const gold = bag.wallet.gold + amount;
    if (!validGold(gold))
        throw new Error('Invalid gold transaction');
    return { ...bag, wallet: { ...bag.wallet, gold } };
}
