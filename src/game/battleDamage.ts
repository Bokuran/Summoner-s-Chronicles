import { shieldPassive, firstHitBonus, VULNERABLE_FACTOR, THORN_RECOVERY, HARPY_BONUS } from './statusSynergies.ts';
import { type Unit, type SkillVisualEvents } from "./battle.ts";
import { passiveSpecies, passive, hurt, heal, pct, applyEffect, setRage, bonusHit, shield, grantBonusEnergy, drainEnergy, charge } from "./battleStatuses.ts";
import { clearMarks } from "./combatCombos.ts";
import { towerTrial } from "./towerTrials.ts";
export function direct(a: Unit, d: Unit, n: number, pierce: number, lines: string[], events?: SkillVisualEvents): number {
    if (n <= 0 || !d.hp)
        return 0;
    const attackerSpecies = passiveSpecies(a.beast), defenderSpecies = passiveSpecies(d.beast);
    if (a.s.weak)
        n = Math.max(1, Math.round(n * .8));
    if (d.s.vulnerable) {
        n = Math.round(n * VULNERABLE_FACTOR);
        if (events)
            events.interaction = { status: 'vulnerable', text: 'Уязвимость · +20% прямого урона' };
    }
    if (attackerSpecies === 'ember' && !a.s.used && a.hp <= a.beast.hp * .3) {
        a.s.used = true;
        n = Math.round(n * 1.4);
        passive(a, lines);
    }
    const opening = firstHitBonus(attackerSpecies, a.s.used, d.s);
    if (opening) {
        a.s.used = true;
        n = Math.round(n * opening.factor);
        if (events)
            events.interaction = { status: opening.status, text: `Пассивный навык · +${Math.round((opening.factor - 1) * 100)}% прямого урона` };
        passive(a, lines);
    }
    const potentialAbsorb = Math.min(d.s.shield, n);
    const absorb = Math.min(d.s.shield, Math.max(0, n - Math.round(n * pierce)));
    d.s.shield -= absorb;
    const lost = hurt(d, n - absorb, lines);
    if (events)
        events.pierced += Math.min(potentialAbsorb - absorb, lost);
    lines.push(`${a.beast.name}: ${lost} урона HP${absorb ? ` · щит −${absorb}` : ''}.`);
    if (d.hp && lost && defenderSpecies === 'veilram' && !d.s.used && d.hp <= d.beast.hp * .5) {
        d.s.used = true;
        passive(d, lines);
        heal(d, pct(d, .08), lines);
    }
    if (d.hp && lost && d.s.counter && defenderSpecies === 'faultmole' && !d.s.used) {
        d.s.used = true;
        passive(d, lines);
        applyEffect(a, 'weak', 1, lines, true);
    }
    if (d.hp && lost && defenderSpecies === 'aether' && !d.s.used && d.hp <= d.beast.hp * .5) {
        d.s.used = true;
        d.s.burn = 0;
        d.s.bleed = 0;
        d.s.weak = 0;
        d.s.vulnerable = 0;
        clearMarks(d.s);
        passive(d, lines);
        setRage(d, .20, lines);
    }
    if (d.hp && defenderSpecies === 'iron' && lost && !d.s.used && d.hp <= d.beast.hp * .35) {
        d.s.used = true;
        passive(d, lines);
    }
    if (d.hp && defenderSpecies === 'quartz' && !d.s.ready && (lost || absorb)) {
        if (++d.s.count >= 3) {
            d.s.count = 0;
            d.s.ready = true;
            lines.push(`${d.beast.name}: резонанс готов.`);
        }
    }
    if (attackerSpecies === 'harpy' && lost && d.s.bleed) {
        passive(a, lines);
        bonusHit(a, d, Math.round(a.beast.attack * HARPY_BONUS), lines);
        if (events)
            events.interaction = { status: 'bleed', text: 'Запах крови · дополнительный удар' };
    }
    if (attackerSpecies === 'thorn' && d.s.weak && lost) {
        passive(a, lines);
        const before = a.hp;
        heal(a, lost * THORN_RECOVERY, lines);
        if (events && a.hp > before)
            events.interaction = { status: 'weak', text: `Терновый пир · +${a.hp - before} HP` };
    }
    const trial = towerTrial(d.beast.trial);
    if (trial && 'reaction' in trial && d.hp > 0 && lost && !d.s.used && d.hp <= d.beast.hp * .5) {
        d.s.used = true;
        passive(d, lines);
        switch (trial.reaction) {
            case 'shield':
                shield(d, .14, lines);
                break;
            case 'heal':
                heal(d, pct(d, .10), lines);
                break;
            case 'energy':
                grantBonusEnergy(d);
                break;
            case 'vulnerable':
                applyEffect(a, 'vulnerable', 1, lines, true);
                break;
            case 'chorus':
                shield(d, .20, lines);
                drainEnergy(a, 1, lines, events);
                break;
            case 'noctyl':
                heal(d, pct(d, .12), lines);
                grantBonusEnergy(d);
                applyEffect(a, 'vulnerable', 1, lines, true);
                break;
        }
    }
    if (d.beast.trial === 'thornwarden' && d.hp > 0 && lost && !d.s.used && d.hp <= d.beast.hp * .45) {
        d.s.used = true;
        passive(d, lines);
        shield(d, .18, lines);
        applyEffect(a, 'weak', 1, lines, true);
    }
    if (d.hp && defenderSpecies === 'scarab' && lost && d.energy === 0 && !d.s.used) {
        d.s.used = true;
        grantBonusEnergy(d);
        passive(d, lines);
    }
    const shieldResponse = shieldPassive(defenderSpecies);
    if (d.hp && shieldResponse?.mode === 'energy' && absorb && !d.s.shield && !d.s.used) {
        d.s.used = true;
        grantBonusEnergy(d);
        passive(d, lines);
    }
    if (d.hp && shieldResponse?.mode === 'regen' && absorb && !d.s.shield && !d.s.used) {
        d.s.used = true;
        passive(d, lines);
        applyEffect(d, 'regen', shieldResponse.value, lines);
    }
    if (attackerSpecies === 'moon' && a.hp <= a.beast.hp * .5 && lost) {
        passive(a, lines);
        heal(a, lost * .2, lines);
    }
    if (d.hp && defenderSpecies === 'stone' && !d.s.used && d.hp <= d.beast.hp * .5) {
        d.s.used = true;
        passive(d, lines);
        setRage(d, .30, lines);
    }
    if (d.hp && absorb && shieldResponse?.mode === 'reflect') {
        passive(d, lines);
        bonusHit(d, a, Math.max(1, Math.round(absorb * shieldResponse.value)), lines);
    }
    if (a.hp && absorb && attackerSpecies === 'spark')
        charge(a, d, lines);
    if (d.hp && d.s.ready && defenderSpecies === 'fern') {
        d.s.ready = false;
        passive(d, lines);
        applyEffect(a, 'weak', 2, lines);
    }
    if (d.hp && d.s.ready && defenderSpecies === 'obsidian') {
        d.s.ready = false;
        passive(d, lines);
        bonusHit(d, a, Math.round(d.beast.attack * .35), lines);
    }
    if (d.hp && defenderSpecies === 'cinder') {
        passive(d, lines);
        applyEffect(a, 'burn', 2, lines);
    }
    if (d.hp && d.s.counter && (lost || absorb)) {
        const power = d.s.counter / 100;
        delete d.s.counter;
        delete d.s.counterRounds;
        lines.push(`${d.beast.name}: контратака.`);
        bonusHit(d, a, Math.round(d.beast.attack * power), lines);
    }
    return lost;
}
