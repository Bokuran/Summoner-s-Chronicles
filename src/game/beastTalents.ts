import { earnedDevelopmentLevel, beastLevelProgress, type BeastId, type Progress, type Beast, type PlayableAction } from './battle.ts';
export const BEAST_TALENT_PATHS = ['power', 'resilience', 'tempo'] as const;
export type BeastTalentPath = typeof BEAST_TALENT_PATHS[number];
export type BeastTalentRanks = Record<BeastTalentPath, number>;
export type BeastTalents = Partial<Record<BeastId, BeastTalentRanks>>;
export const MAX_BEAST_TALENT_RANK = 3;
export const MAX_BEAST_TALENT_POINTS = 6;
export const BEAST_TALENT_INFO = {
    power: { name: 'Мощь', description: '+2 АТК за ранг.', mastery: 'Мастерство: +8% к коэффициенту прямого урона врождённых навыков.' },
    resilience: { name: 'Стойкость', description: '+2 брони за ранг.', mastery: 'Мастерство: +3 брони при надетой броне.' },
    tempo: { name: 'Темп', description: '+3 SPD за ранг.', mastery: 'Мастерство: +8% к коэффициенту прямого урона навыка оружия.' },
} as const;
export const emptyBeastTalents = (): BeastTalentRanks => ({ power: 0, resilience: 0, tempo: 0 });
export function beastTalentPoints(level: number): number { return Math.min(MAX_BEAST_TALENT_POINTS, Math.max(0, Math.floor(level / 5))); }
export function spentBeastTalentPoints(ranks: BeastTalentRanks): number { return BEAST_TALENT_PATHS.reduce((n, path) => n + ranks[path], 0); }
export function beastTalentRanks(progress: Progress, id: BeastId): BeastTalentRanks { return progress.beastTalents?.[id] ?? emptyBeastTalents(); }
export function availableBeastTalentPoints(progress: Progress, id: BeastId): number { return progress.cards.includes(id) ? Math.max(0, beastTalentPoints(beastLevelProgress(id, progress).level) - spentBeastTalentPoints(beastTalentRanks(progress, id))) : 0; }
export function learnBeastTalent(progress: Progress, id: BeastId, path: BeastTalentPath, inBattle: boolean): Progress {
    if (inBattle || !progress.cards.includes(id) || !BEAST_TALENT_PATHS.includes(path))
        return progress;
    const ranks = beastTalentRanks(progress, id);
    if (ranks[path] >= MAX_BEAST_TALENT_RANK || availableBeastTalentPoints(progress, id) <= 0)
        return progress;
    return { ...progress, beastTalents: { ...progress.beastTalents, [id]: { ...ranks, [path]: ranks[path] + 1 } } };
}
export function resetBeastTalents(progress: Progress, id: BeastId, inBattle: boolean): Progress {
    if (inBattle || !progress.cards.includes(id) || !progress.beastTalents?.[id])
        return progress;
    const talents = { ...progress.beastTalents };
    delete talents[id];
    const next = { ...progress };
    if (Object.keys(talents).length)
        next.beastTalents = talents;
    else
        delete next.beastTalents;
    return next;
}
export function validBeastTalents(value: unknown, progress: Progress): value is BeastTalents {
    if (!value || typeof value !== 'object' || Array.isArray(value))
        return false;
    return Object.entries(value).every(([id, raw]) => {
        if (!progress.cards.includes(id) || !raw || typeof raw !== 'object' || Array.isArray(raw))
            return false;
        const ranks = raw as BeastTalentRanks;
        return Object.keys(ranks).length === BEAST_TALENT_PATHS.length && BEAST_TALENT_PATHS.every(path => Object.hasOwn(ranks, path) && Number.isInteger(ranks[path]) && ranks[path] >= 0 && ranks[path] <= MAX_BEAST_TALENT_RANK) && spentBeastTalentPoints(ranks) <= beastTalentPoints(earnedDevelopmentLevel(id as BeastId, progress));
    });
}
export function talentAdjustedBeast(beast: Beast, ranks: BeastTalentRanks): Beast {
    if (!spentBeastTalentPoints(ranks))
        return beast;
    return { ...beast, attack: beast.attack + 2 * ranks.power, defense: beast.defense + 2 * ranks.resilience, speed: beast.speed + 3 * ranks.tempo, talentRanks: { ...ranks } };
}
export function talentPower(beast: Beast, action: PlayableAction): number {
    if (action === 'attack')
        return 1;
    return (action === 'weapon' ? beast.talentRanks?.tempo : beast.talentRanks?.power) === 3 ? 1.08 : 1;
}
export function armorMastery(beast: Beast, equipped: boolean): number { return equipped && beast.talentRanks?.resilience === 3 ? 3 : 0; }
