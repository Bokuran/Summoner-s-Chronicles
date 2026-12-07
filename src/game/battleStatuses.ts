import { type Beast, type Unit, canCreateShield, shieldFraction, SHIELD_ROUNDS, SHIELD_LOCK, beastPassive, MAX_ENERGY, type SkillVisualEvents, type TurnEffect } from "./battle.ts";
import { type CombatState, type Effect } from "./tactics.ts";
import { tickMarks } from "./combatCombos.ts";
// Trials have their own passives, even when they share a collectible's base species.
export const passiveSpecies = (beast: Beast) => beast.trial ? undefined : beast.id;
export const pct = (u: Unit, n: number) => Math.max(1, Math.round(u.beast.hp * n));
export function heal(u: Unit, n: number, lines: string[]) {
    if (u.hp <= 0)
        return;
    const amount = Math.min(u.beast.hp - u.hp, Math.max(0, Math.round(n)));
    if (amount) {
        u.hp += amount;
        lines.push(`${u.beast.name}: +${amount} HP.`);
    }
}
export function shield(u: Unit, n: number, lines: string[]) {
    if (u.hp <= 0 || !canCreateShield(u.s))
        return;
    u.s.shield = pct(u, shieldFraction(n));
    u.s.shieldRounds = SHIELD_ROUNDS;
    u.s.shieldLock = SHIELD_LOCK + 1;
    lines.push(`${u.beast.name}: щит ${u.s.shield} (2 раунда).`);
}
export function tickShield(s: CombatState, name: string, lines: string[]) {
    if (s.shield) {
        s.shieldRounds = Math.max(0, (s.shieldRounds ?? 1) - 1);
        if (!s.shieldRounds) {
            s.shield = 0;
            lines.push(`${name}: время щита истекло.`);
        }
    }
    if (!s.shield)
        delete s.shieldRounds;
    if (s.shieldLock)
        s.shieldLock--;
    if (!s.shieldLock)
        delete s.shieldLock;
}
export function passive(u: Unit, lines: string[]) { lines.push(`✦ ${u.beast.name}: ${beastPassive(u.beast).name}!`); }
const labels: Record<Effect, string> = { burn: 'Горение', bleed: 'Кровотечение', regen: 'Регенерация', weak: 'Ослабление', vulnerable: 'Уязвимость', freeze: 'Заморозка' };
export function grantBonusEnergy(u: Unit) {
    if (u.bonusEnergy)
        return;
    const gain = Math.min(1, MAX_ENERGY - u.energy);
    u.energy += gain;
    u.bonusEnergy = gain;
}
export function drainEnergy(unit: Unit, amount: number, lines: string[], events?: SkillVisualEvents) {
    const before = unit.energy;
    unit.energy = Math.max(unit.reserved, unit.energy - amount);
    const drained = before - unit.energy;
    if (!drained)
        return;
    if (events)
        events.drained += drained;
    lines.push(`${unit.beast.name}: −${drained} энергия.`);
}
export function applyEffect(u: Unit, e: Effect, duration: number, lines: string[], tickAfterHit = false) {
    if (!u.hp)
        return;
    if (e === 'freeze') {
        if (u.s.freezeLock || u.s.freeze)
            return;
        u.s.freezeLock = 3;
    }
    u.s[e] = Math.max(u.s[e], duration + Number(tickAfterHit));
    lines.push(`${u.beast.name}: ${labels[e]} (${duration}).`);
}
// All damage sources use the same lethal protection. Periodic damage bypasses shields.
export function hurt(u: Unit, n: number, lines: string[]): number {
    const old = u.hp;
    if (!old || n <= 0)
        return 0;
    u.hp = Math.max(0, old - Math.round(n));
    if (!u.hp && passiveSpecies(u.beast) === 'basalt' && !u.s.used) {
        u.hp = 1;
        u.s.used = true;
        passive(u, lines);
    }
    return old - u.hp;
}
export function bonusHit(a: Unit, d: Unit, n: number, lines: string[]) {
    if (!a.hp || !d.hp)
        return;
    const absorb = Math.min(d.s.shield, n);
    d.s.shield -= absorb;
    const lost = hurt(d, n - absorb, lines);
    lines.push(`${a.beast.name}: дополнительный удар ${lost} HP${absorb ? ` (щит −${absorb})` : ''}.`);
}
export function charge(a: Unit, d: Unit, lines: string[]) {
    if (++a.s.charge >= 3) {
        a.s.charge = 0;
        passive(a, lines);
        bonusHit(a, d, Math.round(a.beast.attack * .6), lines);
    }
}
export function setRage(u: Unit, power: number, lines: string[]) {
    u.s.rage = Math.max(u.s.rage ?? 0, Math.round(power * 100));
    u.s.rageRounds = 3;
    lines.push(`${u.beast.name}: ярость +${u.s.rage}%.`);
}
export function tickReserveStatuses(s: CombatState) {
    for (const key of ['burn', 'bleed', 'regen', 'weak', 'vulnerable'] as const)
        if (s[key])
            s[key]--;
    if (s.freezeLock && !s.freeze)
        s.freezeLock--;
}
export function tickNewStatuses(s: CombatState) {
    tickMarks(s);
    for (const k of ['haste', 'slow', 'rageRounds', 'counterRounds'] as const) {
        if (s[k])
            s[k]!--;
        if (!s[k])
            delete s[k];
    }
    if (!s.rageRounds)
        delete s.rage;
    if (!s.counterRounds)
        delete s.counter;
}
// Legacy duels tick on own action; new encounters tick once at round end.
export function periodic(u: Unit, lines: string[], turnEffects?: TurnEffect[]) {
    for (const e of ['burn', 'bleed'] as const)
        if (u.s[e] && u.hp) {
            u.s[e]--;
            const n = hurt(u, pct(u, e === 'burn' ? .05 : .04), lines);
            lines.push(`${u.beast.name}: ${labels[e]}, −${n} HP.`);
            if (n > 0)
                turnEffects?.push(e);
        }
    if (u.s.regen && u.hp) {
        u.s.regen--;
        const hp = u.hp;
        heal(u, pct(u, .04), lines);
        if (u.hp > hp)
            turnEffects?.push('regen');
    }
}
export function begin(u: Unit, lines: string[], turnEffects?: TurnEffect[], legacy = true): boolean {
    if (legacy)
        periodic(u, lines, turnEffects);
    if (u.s.freezeLock)
        u.s.freezeLock--;
    if (u.s.freeze) {
        u.s.freeze = 0;
        turnEffects?.push('freeze');
        lines.push(`${u.beast.name} пропускает действие: заморозка.`);
        return false;
    }
    return u.hp > 0;
}
export function finish(u: Unit) {
    if (u.s.weak)
        u.s.weak--;
    if (u.s.vulnerable)
        u.s.vulnerable--;
}
