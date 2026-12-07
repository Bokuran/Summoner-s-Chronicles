import { weaponReaction } from './weaponReaction.ts';
import { type Unit, type PlayableAction, type SkillVisualEvents, beastMoves, actionCost, MAX_ENERGY, skillRule, extraName, type BeastId, actionName } from "./battle.ts";
import { passiveSpecies, passive, applyEffect, grantBonusEnergy, heal, pct, setRage, shield, drainEnergy, bonusHit, charge, finish } from "./battleStatuses.ts";
import { isInnate } from "./tactics.ts";
import { weaponTactic } from "./equipment.ts";
import { selectReaction, clearMarks, applyMark, MARK_NAMES } from "./combatCombos.ts";
import { talentPower } from "./beastTalents.ts";
import { situationalPower, damage } from "./battleMath.ts";
import { direct } from "./battleDamage.ts";
export function execute(a: Unit, d: Unit, action: PlayableAction, lines: string[], enemy = false, events?: SkillVisualEvents, attackEnergy = 1) {
    const id = passiveSpecies(a.beast), move = isInnate(action) ? beastMoves(a.beast)[action] : undefined;
    const cost = actionCost(a.beast, action);
    const startingEnergy = a.energy;
    const weapon = action === 'weapon' ? weaponTactic(a.beast.gear) : undefined;
    a.reserved = 0;
    a.energy = cost ? a.energy - cost : Math.min(MAX_ENERGY, a.energy + attackEnergy);
    a.guard = !!move?.guard;
    a.s.guarded = a.guard;
    if (events)
        events.guarded = a.guard;
    if (id === 'frost' && !move)
        a.s.count = 0;
    {
        const reaction = selectReaction(move?.reaction ?? (weapon ? weaponReaction(a.beast.gear) : undefined), d.s);
        const power = talentPower(a.beast, action) * (move ? situationalPower(move, d.s, d.hp, d.beast.hp, !!reaction) * (enemy && action === 'skill' ? 1.35 / 1.65 : 1) * (id === 'spark' && action === 'heavy' ? 1 + .15 * a.s.charge : 1) : action === 'weapon' ? skillRule(a.beast, 'weapon').power : 1);
        lines.push(`${action === 'weapon' ? extraName(a.beast.id as BeastId, 'weapon', a.beast.gear) : actionName(a.beast.id as BeastId, action, a.beast)}${enemy && action === 'skill' ? ' (стихийный удар)' : ''}.`);
        const beforeHitHp = d.hp;
        if (power > 0) {
            let multiplier = reaction?.multiplier ?? 1;
            if (weapon?.execute && d.hp <= d.beast.hp * .30)
                multiplier *= 1 + weapon.execute;
            if (weapon?.exploit && d.s.vulnerable)
                multiplier *= 1 + weapon.exploit;
            if (a.s.rage) {
                multiplier *= 1 + a.s.rage / 100;
                delete a.s.rage;
                delete a.s.rageRounds;
                lines.push(`${a.beast.name}: ярость расходуется.`);
            }
            if (id === 'iron' && a.s.used)
                multiplier *= 1.20;
            if (id === 'quartz' && a.s.ready && move) {
                multiplier *= 1.25;
                a.s.ready = false;
                a.s.count = 0;
                passive(a, lines);
            }
            const exploit = !reaction && move?.exploit && d.s[move.exploit] && move.bonus ? { status: move.exploit, text: `+${Math.round(move.bonus * 100)}% к силе навыка` } : undefined;
            direct(a, d, Math.round(damage(a.beast, reaction?.armor ? { ...d.beast, defense: d.beast.defense * (1 - reaction.armor) } : d.beast, power, !!move, d.guard) * multiplier), move?.pierce ?? weapon?.pierce ?? 0, lines, events);
            if (events && exploit)
                events.interaction = exploit;
            if (reaction) {
                if (reaction.mark === 'bleed')
                    d.s.bleed = 0;
                else
                    delete d.s[reaction.mark];
                lines.push(`Комбинация: ${reaction.name}! ${reaction.hint}.`);
                if (events)
                    events.reaction = reaction.name;
                if (reaction.mark === 'thornMark' && d.hp)
                    applyEffect(d, 'burn', 3, lines);
                if (reaction.mark === 'darkMark' && a.hp && id === 'eclipse') {
                    passive(a, lines);
                    grantBonusEnergy(a);
                }
            }
        }
        if (a.hp && d.hp && weapon) {
            if (weapon.bleed)
                applyEffect(d, 'bleed', weapon.bleed, lines);
            if (weapon.slow) {
                d.s.slow = weapon.slow + 1;
                lines.push(`${d.beast.name}: замедление.`);
            }
        }
        if (a.hp && action === 'attack' && id === 'ray' && startingEnergy <= 1 && !a.s.used) {
            a.s.used = true;
            grantBonusEnergy(a);
            passive(a, lines);
        }
        if (a.hp && move) {
            if (id === 'glintnewt' && action === 'ward' && !a.s.used && (a.s.weak || a.s.vulnerable)) {
                a.s.used = true;
                grantBonusEnergy(a);
                passive(a, lines);
            }
            if (id === 'chimeowl' && power > 0 && d.hp < beforeHitHp && !a.energy && !a.s.used) {
                a.s.used = true;
                grantBonusEnergy(a);
                passive(a, lines);
            }
            if (id === 'leviathan' && action === 'ward' && a.hp <= a.beast.hp * .5 && !a.s.used) {
                a.s.used = true;
                passive(a, lines);
                heal(a, pct(a, .18), lines);
            }
            if (id === 'phoenix' && action === 'ward' && (a.s.burn || a.s.bleed)) {
                a.s.burn = 0;
                a.s.bleed = 0;
                passive(a, lines);
                heal(a, pct(a, .12), lines);
            }
            if (move.cleanse) {
                a.s.burn = a.s.bleed = a.s.weak = a.s.vulnerable = 0;
                delete a.s.slow;
                clearMarks(a.s);
                lines.push(`${a.beast.name}: очищение.`);
            }
            if (move.haste) {
                a.s.haste = move.haste + 1;
                lines.push(`${a.beast.name}: ускорение.`);
            }
            if (move.slow && d.hp) {
                d.s.slow = move.slow + 1;
                lines.push(`${d.beast.name}: замедление.`);
            }
            if (move.rage)
                setRage(a, move.rage, lines);
            if (move.counter) {
                a.s.counter = Math.round(move.counter * 100);
                a.s.counterRounds = 2;
                lines.push(`${a.beast.name}: контратака готова.`);
            }
            if (move.shield)
                shield(a, move.shield, lines);
            if (move.heal)
                heal(a, pct(a, move.heal), lines);
            if (move.mark && d.hp) {
                applyMark(d.s, move.mark);
                lines.push(`${d.beast.name}: ${MARK_NAMES[move.mark]} (3 следующих раунда).`);
            }
            if (move.effect)
                applyEffect(move.effect === 'regen' ? a : d, move.effect, move.duration ?? 1, lines);
            if (move.drain && d.hp)
                drainEnergy(d, move.drain, lines, events);
            // Species-specific passives retain their stable slot identifiers.
            if (action === 'ward' && id === 'moss' && !a.s.used) {
                a.s.used = true;
                passive(a, lines);
                applyEffect(a, 'regen', 2, lines);
            }
            if (action === 'ward' && id === 'obsidian')
                a.s.ready = true;
            if (id === 'aqua' && ++a.s.count >= 3) {
                a.s.count = 0;
                passive(a, lines);
                heal(a, pct(a, .08), lines);
            }
            if (id === 'wisp') {
                a.s.mask |= action === 'skill' ? 1 : action === 'heavy' ? 2 : 4;
                if (a.s.mask === 7) {
                    a.s.mask = 0;
                    passive(a, lines);
                    bonusHit(a, d, Math.round(a.beast.attack * .5), lines);
                }
            }
            if (id === 'spark')
                charge(a, d, lines);
            if (id === 'fern' && action === 'ward')
                a.s.ready = true;
            if (id === 'storm' && power > 0 && ++a.s.count >= 3) {
                a.s.count = 0;
                passive(a, lines);
                drainEnergy(d, 1, lines, events);
            }
            if (id === 'frost' && power > 0 && ++a.s.count >= 2) {
                a.s.count = 0;
                passive(a, lines);
                applyEffect(d, 'freeze', 1, lines);
            }
        }
    }
    finish(a);
}
