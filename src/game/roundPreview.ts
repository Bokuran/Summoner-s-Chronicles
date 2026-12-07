import { actionName, duoInitiative, extraName, legalDuoAction, resolveDuoRound, act, type Battle, type Beast, type BeastId, type DuoPlan, type PlayableAction, type VisualPhase } from './battle.ts';
import { bossKind, bossState, BOSS_RULES } from './bossMechanics.ts';
import { REACTIONS, type ComboMark, type Reaction } from './combatCombos.ts';
import { actionTraits } from './squadSynergies.ts';
export const plannedActionName = (beast: Beast, action: PlayableAction) => action === 'weapon' ? extraName(beast.id as BeastId, 'weapon', beast.gear) : actionName(beast.id as BeastId, action, beast);
// A projected turn has no observer outside this function: no audio, persistence or UI events.
export function skillComboHint(b: Battle, id: BeastId, action: PlayableAction, committed: DuoPlan = {}) {
    const fighter = b.team.find(f => f.id === id);
    if (!fighter?.hp || b.status !== 'active' || b.tactics?.allies[id]?.freeze || !b.enemyHp)
        return '';
    let hint = '';
    const observe = (phase: VisualPhase) => {
        if (phase.side !== 'ally' || phase.endRound || (phase.allyId ?? b.activeId) !== id || phase.action !== action)
            return;
        const reaction = actionTraits(fighter.beast, action).reaction;
        if (reaction && phase.skillEvents?.reaction) {
            const rule = REACTIONS[reaction];
            hint = `${rule.name}: ${b.tactics?.enemy[rule.mark] ? 'метка есть' : 'по плану'} · ${rule.hint}`;
        }
        else if (phase.skillEvents?.interaction)
            hint = phase.skillEvents.interaction.text;
    };
    if (!b.duo) {
        if (id === b.activeId)
            act(b, action, observe);
        return hint;
    }
    if (!legalDuoAction(b, id, action))
        return '';
    const plan = { ...committed, [id]: action };
    const pending = b.team.filter(f => f.hp > 0 && !plan[f.id] && !b.tactics?.allies[f.id]?.freeze);
    // The basic attack models an unfinished slot. The player can replace it before committing.
    for (const f of pending)
        plan[f.id] = 'attack';
    resolveDuoRound(b, plan, observe);
    return hint && pending.length ? hint + ' · предварительно' : hint;
}
export function previewDuoRound(b: Battle, plan: DuoPlan) {
    const snapshot = duoInitiative(b, plan);
    const pending = b.team.filter(f => f.hp > 0 && !snapshot.entries.some(e => e.id === f.id));
    const displayPlan = { ...plan };
    for (const fighter of pending)
        displayPlan[fighter.id] = 'attack';
    const order = pending.length ? duoInitiative(b, displayPlan, snapshot.intent).entries : snapshot.entries;
    const boss = bossState(b), kind = bossKind(b.enemy);
    const entries = order.map(entry => ({ ...entry, pending: pending.some(f => f.id === entry.id), title: entry.id === null && boss?.ready && kind ? BOSS_RULES[kind].title : plannedActionName(entry.beast, entry.action), frozen: !!(entry.id === null ? b.tactics?.enemy.freeze : b.tactics?.allies[entry.id]?.freeze) }));
    const combos: {
        actor: BeastId;
        source: BeastId | null;
        reaction: Reaction;
        name: string;
        hint: string;
    }[] = [];
    if (snapshot.complete) {
        const sources = new Map<ComboMark | 'bleed', BeastId>();
        resolveDuoRound(b, plan, phase => {
            for (const mark of sources.keys())
                if (!phase.enemyCombat[mark] && !phase.skillEvents?.reaction)
                    sources.delete(mark);
            if (phase.side !== 'ally' || !phase.allyId || phase.action === 'skip' || phase.action === 'switch' || phase.action === 'guard' || phase.endRound)
                return;
            const fighter = b.team.find(f => f.id === phase.allyId);
            if (!fighter)
                return;
            const { reaction, marks } = actionTraits(fighter.beast, phase.action);
            if (reaction && phase.skillEvents?.reaction) {
                const rule = REACTIONS[reaction];
                combos.push({ actor: fighter.id, source: sources.get(rule.mark) ?? null, reaction, name: rule.name, hint: rule.hint });
                sources.delete(rule.mark);
            }
            for (const mark of marks)
                if (phase.enemyCombat[mark])
                    sources.set(mark, fighter.id);
        });
    }
    return { ...snapshot, entries, combos, pending, bossReady: !!boss?.ready };
}
