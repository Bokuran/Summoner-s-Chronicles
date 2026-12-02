import { NOCTYL_TRIAL_ID } from './echoTower.ts';
import { nearestExploration, type Waypoint, type Treasure } from './exploration.ts';
import type { Bag } from './inventory.ts';
import { gateFor, nearestCityNpc, encountersFor, type Point, type Zone, type CityNpc } from './world.ts';
import { nearestResource, type Resource } from './inventory.ts';
import { nearestLiveEncounter, type LiveEncounter, type Respawns } from './hunting.ts';
import type { TowerTrial } from './towerTrials.ts';
export type Interaction = {
    kind: 'npc';
    npc: CityNpc;
} | {
    kind: 'resource';
    node: Resource;
} | {
    kind: 'gate';
    zone: Zone;
    enabled: boolean;
} | {
    kind: 'beast';
    beast: LiveEncounter;
} | {
    kind: 'exploration';
    node: Waypoint | Treasure | TowerTrial;
};
// Noncombat interactions take priority over a nearby beast. A closed gate must not hide a fight.
export function selectInteraction(p: Point, zone: Zone, live: readonly LiveEncounter[], depleted: readonly string[], gateEnabled: boolean, canFight: boolean, bag?: Bag, respawns?: Respawns, now = 0): Interaction | null {
    const npc = nearestCityNpc(p, zone);
    if (npc)
        return { kind: 'npc', npc };
    const node = nearestResource(p, depleted, zone);
    if (node)
        return { kind: 'resource', node };
    const gate = gateFor(p, zone);
    if (gate && gateEnabled)
        return { kind: 'gate', zone: gate, enabled: true };
    const exploration = bag && nearestExploration(p, zone, bag, respawns, now, live.find(e => e.trial === NOCTYL_TRIAL_ID));
    if (exploration && (!('kind' in exploration) || exploration.kind !== 'trial' || canFight))
        return { kind: 'exploration', node: exploration };
    const beast = canFight ? nearestLiveEncounter(p, live.filter(e => !e.trial && encountersFor(zone).some(x => x.id === e.id))) : null;
    if (beast)
        return { kind: 'beast', beast };
    return gate ? { kind: 'gate', zone: gate, enabled: false } : null;
}
export function interactionKey(target: Interaction | null): string | null {
    if (!target)
        return null;
    return target.kind === 'npc' ? `npc:${target.npc.id}` : target.kind === 'resource' ? `resource:${target.node.id}` : target.kind === 'gate' ? `gate:${target.zone}:${target.enabled}` : target.kind === 'exploration' ? `exploration:${target.node.id}` : `beast:${target.beast.id}`;
}
