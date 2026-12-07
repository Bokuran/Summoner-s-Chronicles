import { gearBaseId, type Loadout } from './equipment.ts';
import type { Reaction } from './combatCombos.ts';
export function weaponReaction(gear?: Loadout): Reaction | undefined {
    const weapon = gear?.weapon && gearBaseId(gear.weapon);
    return weapon === 'hammer' ? 'shatter' : weapon === 'fang' ? 'rend' : undefined;
}
