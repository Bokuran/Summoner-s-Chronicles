import type { BeastId } from './battle.ts';
import type { CombatState } from './tactics.ts';
export const VULNERABLE_FACTOR = 1.20;
export const THORN_RECOVERY = .25;
export const HARPY_BONUS = .25;
export const SHIELD_PASSIVES = {
    sentinel: { mode: 'reflect', value: .30 },
    tide: { mode: 'regen', value: 2 },
    mossstag: { mode: 'energy', value: 1 },
    frostgolem: { mode: 'energy', value: 1 },
    stargolem: { mode: 'energy', value: 1 },
} as const;
export function shieldPassive(id?: string) {
    return id ? SHIELD_PASSIVES[id as keyof typeof SHIELD_PASSIVES] : undefined;
}
type StatusBonus = {
    status: 'burn' | 'slow' | 'weak' | 'vulnerable';
    factor: number;
};
export const FIRST_HIT_BONUSES: Partial<Record<BeastId, StatusBonus>> = {
    amberlynx: { status: 'burn', factor: 1.20 },
    mistowl: { status: 'slow', factor: 1.15 },
    sunjackal: { status: 'burn', factor: 1.15 },
    reedserpent: { status: 'slow', factor: 1.15 },
    stormlynx: { status: 'vulnerable', factor: 1.15 },
    ashowl: { status: 'burn', factor: 1.15 },
    runelynx: { status: 'weak', factor: 1.15 },
    auroraowl: { status: 'vulnerable', factor: 1.15 },
};
export function firstHitBonus(id: string | undefined, used: boolean, target: CombatState) {
    const bonus = id && FIRST_HIT_BONUSES[id as BeastId];
    return bonus && !used && target[bonus.status] ? bonus : undefined;
}
