import type { CombatState } from './tactics.ts';
export const COMBO_MARKS = ['wet', 'chill', 'thornMark', 'darkMark'] as const;
export type ComboMark = typeof COMBO_MARKS[number];
export const MARK_ROUNDS = 3;
export type Reaction = 'overload' | 'shatter' | 'rend' | 'ignite' | 'eclipse';
export const MARK_NAMES: Record<ComboMark, string> = { wet: 'Намокание', chill: 'Обморожение', thornMark: 'Терновая метка', darkMark: 'Метка тьмы' };
export const REACTIONS = {
    overload: { name: 'Перегрузка', mark: 'wet', multiplier: 1.35, armor: 0, hint: '+35% прямого урона' },
    shatter: { name: 'Раскол', mark: 'chill', multiplier: 1, armor: .30, hint: 'игнорирует 30% брони' },
    rend: { name: 'Рваная рана', mark: 'bleed', multiplier: 1.30, armor: 0, hint: '+30% прямого урона' },
    ignite: { name: 'Воспламенение', mark: 'thornMark', multiplier: 1, armor: 0, hint: 'горение на 3 тика' },
    eclipse: { name: 'Поглощение', mark: 'darkMark', multiplier: 1.40, armor: 0, hint: '+40% прямого урона' },
} as const satisfies Record<Reaction, {
    name: string;
    mark: ComboMark | 'bleed';
    multiplier: number;
    armor: number;
    hint: string;
}>;
export function selectReaction(reaction: Reaction | undefined, target: CombatState) {
    if (!reaction)
        return undefined;
    const rule = REACTIONS[reaction];
    return target[rule.mark] ? rule : undefined;
}
// Application round is not counted; a mark is available for three following rounds.
export function applyMark(state: CombatState, mark: ComboMark) { state[mark] = MARK_ROUNDS + 1; }
export function tickMarks(state: CombatState) {
    for (const mark of COMBO_MARKS) {
        if ((state[mark] ?? 0) > 1)
            state[mark]!--;
        else
            delete state[mark];
    }
}
export function clearMarks(state: CombatState) {
    for (const mark of COMBO_MARKS)
        delete state[mark];
}
export function reactionHint(reaction: Reaction) {
    const r = REACTIONS[reaction];
    return `${r.name}: ${r.hint} при статусе «${r.mark === 'bleed' ? 'Кровотечение' : MARK_NAMES[r.mark]}»; расходует статус.`;
}
