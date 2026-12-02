import { levelProgress, type Progress } from './battle.ts';
import type { Bag } from './inventory.ts';
export const PATHS = ['assault', 'ward', 'balance'] as const;
export type Path = typeof PATHS[number];
export type Summoner = {
    ranks: Record<Path, number>;
    specialization: Path | null;
};
export type SummonerBonus = {
    attack: number;
    defense: number;
};
export const MAX_RANK = 3;
export const SPECIALIZATION_LEVEL = 9;
export const PATH_INFO: Record<Path, {
    name: string;
    specialization: string;
    steps: readonly string[];
    bonus: string;
}> = {
    assault: { name: 'Натиск', specialization: 'Воитель', steps: ['+1 АТК', '+1 АТК', '+1 АТК'], bonus: '+2 АТК' },
    ward: { name: 'Защита', specialization: 'Страж', steps: ['+1 ЗАЩ', '+1 ЗАЩ', '+1 ЗАЩ'], bonus: '+2 ЗАЩ' },
    balance: { name: 'Гармония', specialization: 'Мистик', steps: ['+1 АТК', '+1 ЗАЩ', '+1 АТК'], bonus: '+1 АТК, +1 ЗАЩ' },
};
export function emptySummoner(): Summoner { return { ranks: { assault: 0, ward: 0, balance: 0 }, specialization: null }; }
export function talentPoints(progress: Progress): number { return Math.min(9, Math.floor(levelProgress(progress.xp).level / 3)); }
export function spentPoints(s: Summoner): number { return PATHS.reduce((n, p) => n + s.ranks[p], 0); }
export function canSpecialize(s: Summoner, progress: Progress, path: Path): boolean { return PATHS.includes(path) && s.specialization === null && levelProgress(progress.xp).level >= SPECIALIZATION_LEVEL && s.ranks[path] === MAX_RANK; }
export function learnTalent(bag: Bag, progress: Progress, path: Path, inBattle: boolean): Bag {
    const s = bag.summoner ?? emptySummoner();
    if (inBattle || !PATHS.includes(path) || s.ranks[path] >= MAX_RANK || spentPoints(s) >= talentPoints(progress))
        return bag;
    return { ...bag, summoner: { ...s, ranks: { ...s.ranks, [path]: s.ranks[path] + 1 } } };
}
export function chooseSpecialization(bag: Bag, progress: Progress, path: Path, inBattle: boolean): Bag {
    const s = bag.summoner ?? emptySummoner();
    if (inBattle || !canSpecialize(s, progress, path))
        return bag;
    return { ...bag, summoner: { ...s, specialization: path } };
}
export function resetTalents(bag: Bag, inBattle: boolean): Bag {
    if (inBattle || !bag.summoner)
        return bag;
    const next = { ...bag };
    delete next.summoner;
    return next;
}
export function summonerBonus(s?: Summoner): SummonerBonus {
    if (!s)
        return { attack: 0, defense: 0 };
    return { attack: s.ranks.assault + (s.ranks.balance >= 1 ? 1 : 0) + (s.ranks.balance >= 3 ? 1 : 0) + (s.specialization === 'assault' ? 2 : s.specialization === 'balance' ? 1 : 0), defense: s.ranks.ward + (s.ranks.balance >= 2 ? 1 : 0) + (s.specialization === 'ward' ? 2 : s.specialization === 'balance' ? 1 : 0) };
}
export function validSummoner(value: unknown, progress: Progress): value is Summoner {
    if (!value || typeof value !== 'object' || Array.isArray(value))
        return false;
    const s = value as Summoner;
    if (Object.keys(s).length !== 2 || !s.ranks || typeof s.ranks !== 'object' || Array.isArray(s.ranks) || Object.keys(s.ranks).length !== PATHS.length)
        return false;
    if (!PATHS.every(p => Number.isInteger(s.ranks[p]) && s.ranks[p] >= 0 && s.ranks[p] <= MAX_RANK) || spentPoints(s) > talentPoints(progress))
        return false;
    return s.specialization === null || (PATHS.includes(s.specialization) && s.ranks[s.specialization] === MAX_RANK && levelProgress(progress.xp).level >= SPECIALIZATION_LEVEL);
}
