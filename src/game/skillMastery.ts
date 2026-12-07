import { earnedDevelopmentLevel, beastLevelProgress, type Beast, type BeastId, type Progress } from './battle.ts';
import { MOVES, type Innate, type Move } from './tactics.ts';
export const MASTERY_SLOTS = ['skill', 'heavy', 'ward'] as const;
export const MASTERY_CHOICES = ['damage', 'effect', 'tempo'] as const;
export type MasteryChoice = typeof MASTERY_CHOICES[number];
export type SkillMastery = Partial<Record<Innate, MasteryChoice>>;
export type BeastSkillMastery = Partial<Record<BeastId, SkillMastery>>;
export const MASTERY_NAMES: Record<MasteryChoice, string> = { damage: 'Сила', effect: 'Эффект', tempo: 'Темп' };
export const MAX_MASTERY_POINTS = 3;
export function masteryPoints(level: number): number { return Math.min(MAX_MASTERY_POINTS, Math.max(0, Math.floor(level / 10))); }
export function masteryFor(progress: Progress, id: BeastId): SkillMastery { return progress.beastSkillMastery?.[id] ?? {}; }
export function availableMasteryPoints(progress: Progress, id: BeastId): number {
    return progress.cards.includes(id) ? Math.max(0, masteryPoints(beastLevelProgress(id, progress).level) - Object.keys(masteryFor(progress, id)).length) : 0;
}
const percent = (n: number) => `${+(n * 100).toFixed(1)}%`;
// One native secondary parameter per upgrade, in explicit priority order.
// Shield, hard control, energy drain and combo mark duration are never amplified.
export function enhancedEffect(move: Move): {
    move: Move;
    description: string;
} | undefined {
    if (move.shield || move.guard || move.effect === 'freeze')
        return undefined;
    if (move.heal && move.heal < .25) {
        const heal = Math.min(.25, Math.round(move.heal * 1.2 * 1000) / 1000);
        return { move: { ...move, heal }, description: `Лечение: ${percent(move.heal)} → ${percent(heal)} макс. HP.` };
    }
    if (move.pierce && move.pierce < .8) {
        const pierce = Math.min(.8, Math.round((move.pierce + .1) * 100) / 100);
        return { move: { ...move, pierce }, description: `Пробитие щита: ${percent(move.pierce)} → ${percent(pierce)}.` };
    }
    if (move.rage && move.rage < .35) {
        const rage = Math.min(.35, Math.round((move.rage + .05) * 100) / 100);
        return { move: { ...move, rage }, description: `Ярость: +${percent(move.rage)} → +${percent(rage)} к следующему удару.` };
    }
    if (move.counter && move.counter < .55) {
        const counter = Math.min(.55, Math.round((move.counter + .1) * 100) / 100);
        return { move: { ...move, counter }, description: `Контратака: ${percent(move.counter)} → ${percent(counter)} АТК.` };
    }
    if (move.execute && move.execute < .45) {
        const execute = Math.min(.45, Math.round((move.execute + .1) * 100) / 100);
        return { move: { ...move, execute }, description: `Добивание: +${percent(move.execute)} → +${percent(execute)} урона при HP цели ≤30%.` };
    }
    if (move.bonus && move.exploit && move.bonus < .35) {
        const bonus = Math.min(.35, Math.round((move.bonus + .1) * 100) / 100);
        return { move: { ...move, bonus }, description: `Условный бонус (без реакции): +${percent(move.bonus)} → +${percent(bonus)}.` };
    }
    if (move.effect && ['burn', 'bleed', 'regen'].includes(move.effect) && (move.duration ?? 1) < 3) {
        const duration = (move.duration ?? 1) + 1;
        return { move: { ...move, duration }, description: `${({ burn: 'Горение', bleed: 'Кровотечение', regen: 'Регенерация' } as const)[move.effect as 'burn' | 'bleed' | 'regen']}: ${duration - 1} → ${duration} тика.` };
    }
    return undefined;
}
export function masteryOptions(id: BeastId, slot: Innate): Partial<Record<MasteryChoice, string>> {
    const move = MOVES[id][slot];
    const options: Partial<Record<MasteryChoice, string>> = {};
    if (id === 'dawnstag' && slot === 'ward')
        return options;
    if (move.power > 0)
        options.damage = '+10% к коэффициенту прямого урона.';
    const effect = enhancedEffect(move);
    if (effect)
        options.effect = effect.description;
    // Frost has a species passive that freezes after repeated innate attacks.
    // Storm has repeated energy drain. Leave their cadence intact, too.
    if (!move.shield && !move.guard && move.effect !== 'freeze' && !move.drain && id !== 'frost' && id !== 'storm')
        options.tempo = 'Перезарядка −1 полный раунд (минимум 1).';
    return options;
}
export function setSkillMastery(progress: Progress, id: BeastId, slot: Innate, choice: MasteryChoice | null, inBattle: boolean): Progress {
    if (inBattle || !progress.cards.includes(id) || !MASTERY_SLOTS.includes(slot))
        return progress;
    const current = masteryFor(progress, id);
    if (choice === null ? !current[slot] : !MASTERY_CHOICES.includes(choice) || !masteryOptions(id, slot)[choice] || (!current[slot] && !availableMasteryPoints(progress, id)) || current[slot] === choice)
        return progress;
    const next = { ...current };
    if (choice === null)
        delete next[slot];
    else
        next[slot] = choice;
    const all = { ...progress.beastSkillMastery };
    if (Object.keys(next).length)
        all[id] = next;
    else
        delete all[id];
    const result = { ...progress };
    if (Object.keys(all).length)
        result.beastSkillMastery = all;
    else
        delete result.beastSkillMastery;
    return result;
}
export function validSkillMastery(value: unknown, progress: Progress): value is BeastSkillMastery {
    if (!value || typeof value !== 'object' || Array.isArray(value))
        return false;
    return Object.entries(value).every(([id, raw]) => {
        if (!progress.cards.includes(id) || !raw || typeof raw !== 'object' || Array.isArray(raw))
            return false;
        const entries = Object.entries(raw);
        return entries.length > 0 && entries.length <= masteryPoints(earnedDevelopmentLevel(id as BeastId, progress)) && entries.every(([slot, choice]) => MASTERY_SLOTS.includes(slot as Innate) && MASTERY_CHOICES.includes(choice as MasteryChoice) && !!masteryOptions(id as BeastId, slot as Innate)[choice as MasteryChoice]);
    });
}
export function masteryAdjustedBeast(beast: Beast, progress: Progress, id: BeastId): Beast {
    const mastery = masteryFor(progress, id);
    return Object.keys(mastery).length ? { ...beast, skillMastery: { ...mastery } } : beast;
}
export function chosenMastery(beast: Beast, slot: Innate): MasteryChoice | undefined {
    if (beast.trial)
        return undefined;
    const choice = beast.skillMastery?.[slot];
    return choice && masteryOptions(beast.id as BeastId, slot)[choice] ? choice : undefined;
}
export function masteredMove(beast: Beast, slot: Innate, move: Move): Move {
    const choice = chosenMastery(beast, slot);
    if (choice === 'damage')
        return { ...move, power: move.power * 1.1 };
    if (choice === 'effect')
        return enhancedEffect(move)?.move ?? move;
    return move;
}
export function masteredCooldown(beast: Beast, slot: Innate, base: number): number {
    return chosenMastery(beast, slot) === 'tempo' ? Math.max(1, base - 1) : base;
}
