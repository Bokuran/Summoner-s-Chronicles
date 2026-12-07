import { type Element, type Beast } from "./battle.ts";
import { type Move, type CombatState } from "./tactics.ts";
export const WINS: Record<Element, readonly Element[]> = { water: ['fire', 'earth'], fire: ['nature', 'air'], nature: ['water', 'lightning'], lightning: ['water', 'air'], earth: ['lightning', 'fire'], air: ['earth', 'nature'] };
export function combatDamage(a: Beast, b: Beast, power = 1, elemental = false, guard = false): number { return damage(a, b, power, elemental, guard); }
export function multiplier(a: Element, b: Element) { return WINS[a].includes(b) ? 1.5 : WINS[b].includes(a) ? .75 : 1; }
export function damage(a: Beast, b: Beast, power = 1, elemental = false, guard = false) { return Math.max(1, Math.round((a.attack * power - b.defense) * (elemental ? multiplier(a.element, b.element) : 1) * (guard ? .45 : 1))); }
export function situationalPower(move: Move, state: CombatState, hp: number, maxHp: number, suppressExploit = false): number {
    return move.power * (!suppressExploit && move.exploit && state[move.exploit] ? 1 + (move.bonus ?? 0) : 1) * (move.execute && hp <= maxHp * .30 ? 1 + move.execute : 1);
}
