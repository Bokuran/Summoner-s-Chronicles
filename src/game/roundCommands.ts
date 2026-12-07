import { beastMoves, legalDuoAction, type Battle, type BeastId, type DuoPlan, type PlayableAction } from './battle.ts';
export type SlotOwners = Partial<Record<BeastId, string>>;
export type RoundCommand = Readonly<{
    turn: number;
    controller: string;
    participant: BeastId;
    side: 'ally';
    action: PlayableAction;
    target: 'enemy' | 'self' | null;
}>;
export function localSlotOwners(battle: Battle): SlotOwners {
    return Object.fromEntries(battle.team.map(f => [f.id, 'local']));
}
// Current abilities have one legal primary target. Mixed attacks can also affect the user.
export function primaryTarget(battle: Battle, id: BeastId, action: PlayableAction) {
    const actor = battle.team.find(f => f.id === id);
    if (!actor)
        return null;
    if (action === 'attack' || action === 'weapon')
        return 'enemy';
    const move = beastMoves(actor.beast)[action];
    return move.power > 0 || move.slow || move.drain || move.mark || (move.effect && move.effect !== 'regen') ? 'enemy' : 'self';
}
export function remainingParticipants(battle: Battle, plan: DuoPlan) {
    return battle.team.filter(f => f.hp > 0 && !battle.tactics?.allies[f.id]?.freeze && !plan[f.id]);
}
export function acceptRoundCommand(battle: Battle, plan: DuoPlan, owners: SlotOwners, command: RoundCommand) {
    const { participant, action, target } = command;
    if (command.turn !== battle.turn || command.side !== 'ally' || !owners[participant] || owners[participant] !== command.controller ||
        !legalDuoAction(battle, participant, action) || !target || primaryTarget(battle, participant, action) !== target || battle.tactics?.allies[participant]?.freeze)
        return null;
    const actions = { ...plan, [participant]: action };
    for (const [id, selected] of Object.entries(actions)) {
        const slot = battle.team.find(f => f.id === id);
        if (!slot || !owners[slot.id] || battle.tactics?.allies[slot.id]?.freeze || !legalDuoAction(battle, slot.id, selected))
            return null;
    }
    const next = remainingParticipants(battle, actions)[0];
    return { actions, next: next?.id, ready: !next };
}
