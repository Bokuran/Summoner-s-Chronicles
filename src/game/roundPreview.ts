import { actionName, beastMoves, duoInitiative, extraName, legalDuoAction, type Battle, type Beast, type BeastId, type DuoPlan, type PlayableAction } from './battle.ts';
import { bossKind, bossState, BOSS_RULES } from './bossMechanics.ts';
import { REACTIONS, MARK_NAMES, type ComboMark, type Reaction } from './combatCombos.ts';
import { weaponTactic } from './equipment.ts';
type Mark = ComboMark | 'bleed';
export const plannedActionName = (beast: Beast, action: PlayableAction) => action === 'weapon' ? extraName(beast.id as BeastId, 'weapon', beast.gear) : actionName(beast.id as BeastId, action, beast);
function traits(beast: Beast, action: PlayableAction): {
    marks: Mark[];
    reaction?: Reaction;
} {
    if (action === 'attack')
        return { marks: [] };
    if (action === 'weapon')
        return { marks: weaponTactic(beast.gear)?.bleed ? ['bleed'] : [], reaction: beast.gear?.weapon === 'hammer' ? 'shatter' : beast.gear?.weapon === 'fang' ? 'rend' : undefined };
    const move = beastMoves(beast)[action];
    return { marks: [...(move.mark ? [move.mark] : []), ...(move.effect === 'bleed' ? ['bleed' as const] : [])], reaction: move.power > 0 ? move.reaction : undefined };
}
export function skillComboHint(b: Battle, id: BeastId, action: PlayableAction) {
    const f = b.team.find(f => f.id === id);
    if (!f || !legalDuoAction(b, id, action))
        return '';
    const { marks, reaction } = traits(f.beast, action);
    if (reaction && b.tactics?.enemy[REACTIONS[reaction].mark])
        return `${REACTIONS[reaction].name}: метка есть`;
    if (reaction)
        return `${REACTIONS[reaction].name}: нужна метка`;
    return marks.length ? `Метка: ${marks.map(m => m === 'bleed' ? 'кровотечение' : MARK_NAMES[m]).join(', ')}` : '';
}
// Optimistic plan hints, never a damage prediction. Enemy actions, death and control can invalidate a combo.
export function previewDuoRound(b: Battle, plan: DuoPlan) {
    const snapshot = duoInitiative(b, plan);
    const boss = bossState(b), kind = bossKind(b.enemy);
    const entries = snapshot.entries.map(entry => ({ ...entry, title: entry.id === null && boss?.ready && kind ? BOSS_RULES[kind].title : plannedActionName(entry.beast, entry.action), frozen: !!(entry.id === null ? b.tactics?.enemy.freeze : b.tactics?.allies[entry.id]?.freeze) }));
    const combos: {
        actor: BeastId;
        source: BeastId | null;
        reaction: Reaction;
        name: string;
        hint: string;
    }[] = [];
    if (snapshot.complete) {
        const marks = new Map<Mark, BeastId | null>();
        for (const mark of ['wet', 'chill', 'thornMark', 'darkMark', 'bleed'] as const)
            if (b.tactics?.enemy[mark])
                marks.set(mark, null);
        for (const entry of entries) {
            if (!entry.id || entry.frozen)
                continue;
            const move = traits(entry.beast, entry.action);
            if (move.reaction) {
                const rule = REACTIONS[move.reaction];
                if (marks.has(rule.mark)) {
                    combos.push({ actor: entry.id, source: marks.get(rule.mark)!, reaction: move.reaction, name: rule.name, hint: rule.hint });
                    marks.delete(rule.mark);
                }
            }
            for (const mark of move.marks)
                marks.set(mark, entry.id);
        }
    }
    return { ...snapshot, entries, combos, pending: b.team.filter(f => f.hp > 0 && !snapshot.entries.some(e => e.id === f.id)), bossReady: !!boss?.ready };
}
