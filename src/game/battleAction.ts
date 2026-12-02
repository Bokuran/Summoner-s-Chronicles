import { act, switchBeast, resolveDuoRound, type DuoPlan, type Action, type Battle, type BeastId, type VisualPhase } from './battle.ts';
export type BattleAction = Action | {
    switchTo: BeastId;
} | {
    duoPlan: DuoPlan;
};
// One authoritative action result and the exact phases emitted by the existing engine.
export function resolveBattleAction(battle: Battle, action: BattleAction): {
    next: Battle;
    phases: VisualPhase[];
} {
    const phases: VisualPhase[] = [];
    const emit = (phase: VisualPhase) => phases.push(phase);
    const next = typeof action === 'string' ? act(battle, action, emit) : 'duoPlan' in action ? resolveDuoRound(battle, action.duoPlan, emit) : switchBeast(battle, action.switchTo, emit);
    return { next, phases };
}
