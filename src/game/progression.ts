import type { Progress } from './battleRewards.ts';
export const BEAST_LEVEL_MAX = 100;
export const TOWER_VICTORIES = ['echo-noctyl', 'star-crown'] as const;
export type TowerVictory = typeof TOWER_VICTORIES[number];
export const DEVELOPMENT_STAGES = [
    { limit: 25, boss: 'aether' },
    { limit: 50, boss: 'echo-noctyl' },
    { limit: 75, boss: 'star-crown' },
    { limit: 100, boss: null },
] as const;
export function developmentCap(progress: Pick<Progress, 'defeated' | 'towerVictories'>): number {
    for (const stage of DEVELOPMENT_STAGES) {
        if (stage.boss === null)
            return stage.limit;
        const won = stage.boss === 'aether' ? progress.defeated.includes(stage.boss) : progress.towerVictories?.includes(stage.boss);
        if (!won)
            return stage.limit;
    }
    return BEAST_LEVEL_MAX;
}
export function xpCost(level: number): number {
    return 40 + 20 * (level - 1) + 4 * Math.max(0, level - 25);
}
export function xpBetweenLevels(from: number, to: number): number {
    let total = 0;
    for (let level = from; level < Math.min(to, BEAST_LEVEL_MAX); level++)
        total += xpCost(level);
    return total;
}
export function effectiveLevel(xp: number, startLevel: number, cap: number) {
    let level = Math.min(startLevel, cap), remaining = Math.max(0, xp);
    while (level < cap && remaining >= xpCost(level))
        remaining -= xpCost(level++);
    return { level, remaining: level === cap ? 0 : remaining, required: xpCost(level), capped: level === cap, cap };
}
// Fixed encounter levels. The strength of the player's party is irrelevant here.
export function trialLevel(zone: string, original: number, id: string): number {
    if (id === 'elite-grove')
        return 88;
    if (id === 'elite-ridge')
        return 96;
    const floor = Number(zone.replace(/^(echo|star)/, ''));
    if (!Number.isInteger(floor) || floor < 1 || floor > 10)
        return original;
    return (zone.startsWith('echo') ? 26 : 51) + Math.round((floor - 1) * 24 / 9);
}
