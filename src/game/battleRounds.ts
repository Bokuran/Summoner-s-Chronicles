import { firstHitBonus, VULNERABLE_FACTOR } from "./statusSynergies.ts";
import { type Battle, type FighterState, type BeastId, type PlayableAction, type VisualObserver, plannedEnemyAction, initiativeOrder, type Unit, actionCost, statusSpeed, phaseValues, type TurnEffect, type SkillVisualEvents, innateCooldown, isExtra, skillRule, reportPhase, replace, sync, type Action, PLAYABLE_ACTIONS, hasWeaponSkill, shieldSkillBlocked, extraCooldown, beastMoves, type Beast, MAX_ENERGY, copyTactics, tick, DUO_ATTACK_ENERGY, revivedCombat, revivedHp, type VisualPhase, SKILL_COST } from "./battle.ts";
import { type Tactics, isInnate, emptyCombat } from "./tactics.ts";
import { begin, finish, tickShield, tickNewStatuses, tickReserveStatuses, passiveSpecies, grantBonusEnergy, passive, applyEffect, drainEnergy, periodic } from "./battleStatuses.ts";
import { execute } from "./battleAbility.ts";
import { combatRole } from "./combatRoles.ts";
import { selectReaction, applyMark } from "./combatCombos.ts";
import { situationalPower, damage } from "./battleMath.ts";
import { bossState, bossKind, BOSS_RULES, bossInterruptDamage, advanceBoss } from "./bossMechanics.ts";
import { direct } from "./battleDamage.ts";
function resolveRound(b: Battle, team: FighterState[], id: BeastId, action: PlayableAction | 'switch', t: Tactics, lines: string[], observer?: VisualObserver): Battle {
    let f = team.find(x => x.id === id)!;
    // Decisions and ordering are locked from the same public pre-round snapshot.
    const intent = plannedEnemyAction(b);
    const order = initiativeOrder(b);
    const a: Unit = { beast: f.beast, hp: f.hp, energy: f.energy, s: t.allies[id]!, guard: false, reserved: action === 'switch' ? 0 : actionCost(f.beast, action) };
    const e: Unit = { beast: b.enemy, hp: b.enemyHp, energy: t.enemyEnergy, s: t.enemy, guard: false, reserved: actionCost(b.enemy, intent) };
    // Temporary specialized guards are symmetric and only protect the remaining current round.
    for (const state of [...Object.values(t.allies), t.enemy])
        state.guarded = false;
    // Both sides' cooldowns tick once, even when the planned action never executes.
    for (const k of ['skill', 'heavy', 'ward'] as const) {
        const n = (t.enemyCd[k] ?? 0) - 1;
        if (n > 0)
            t.enemyCd[k] = n;
        else
            delete t.enemyCd[k];
    }
    const firstName = order.first === 'ally' ? (action === 'switch' ? 'Смена зверя' : a.beast.name) : e.beast.name;
    // On a switch the presentation event was already emitted by switchBeast.
    const initiativeLine = `Инициатива: ${firstName} первым · SPD ${statusSpeed(a.beast, a.s)} / ${statusSpeed(e.beast, e.s)}.`;
    let firstPhase = true;
    for (const side of [order.first, order.second] as const) {
        if (!a.hp || !e.hp)
            break;
        if (side === 'ally' && action === 'switch')
            continue;
        const actor = side === 'ally' ? a : e, target = side === 'ally' ? e : a;
        const selected = side === 'ally' ? action as PlayableAction : intent;
        const old = phaseValues(a, e), start = lines.length;
        if (firstPhase) {
            lines.push(initiativeLine);
            firstPhase = false;
        }
        const turnEffects: TurnEffect[] = [];
        const skillEvents: SkillVisualEvents = { pierced: 0, drained: 0, guarded: false };
        const allowed = begin(actor, lines, turnEffects);
        if (allowed) {
            execute(actor, target, selected, lines, side === 'enemy', observer ? skillEvents : undefined);
            if (side === 'ally') {
                if (selected === 'skill')
                    f = { ...f, cooldown: innateCooldown(f.beast, 'skill') };
                else if (isExtra(selected))
                    f = { ...f, extraCooldowns: { ...f.extraCooldowns, [selected]: skillRule(f.beast, selected).cd } };
            }
            else if (isInnate(selected))
                t.enemyCd[selected] = innateCooldown(e.beast, selected);
        }
        else {
            actor.reserved = 0;
            finish(actor);
        }
        reportPhase(observer, side, allowed ? selected : 'skip', a, e, old, lines.slice(start), turnEffects, skillEvents);
    }
    a.s.guarded = false;
    e.s.guarded = false;
    for (const fighter of team) {
        tickShield(t.allies[fighter.id]!, fighter.beast.name, lines);
        tickNewStatuses(t.allies[fighter.id]!);
        if (fighter.id !== id)
            tickReserveStatuses(t.allies[fighter.id]!);
    }
    tickShield(e.s, e.beast.name, lines);
    tickNewStatuses(e.s);
    f = { ...f, hp: a.hp, energy: a.energy };
    team = replace(team, f);
    t.enemyEnergy = e.energy;
    let status: Battle['status'] = 'active';
    if (e.hp === 0) {
        e.s.shield = 0;
        delete e.s.shieldRounds;
        status = 'victory';
        lines.push('Противник повержен!');
    }
    else if (team.every(x => x.hp === 0))
        status = 'defeat';
    if (!a.hp) {
        a.s.shield = 0;
        delete a.s.shieldRounds;
        lines.push(`${a.beast.name} больше не может сражаться.`);
        if (status === 'active')
            lines.push('Выбери живого зверя из резерва.');
    }
    return sync({ ...b, ...(order.nextTie ? { initiativeTie: order.nextTie } : {}), tactics: t, enemyHp: e.hp, turn: status === 'victory' ? b.turn : b.turn + 1, status, lastAction: action, log: [...b.log, ...lines].slice(-100) }, team, id);
}
export type DuoPlan = Partial<Record<BeastId, PlayableAction>>;
export function legalDuoAction(b: Battle, id: BeastId, action: Action): action is PlayableAction {
    const f = b.team.find(x => x.id === id);
    if (!b.duo || b.status !== 'active' || !f?.hp || action === 'guard' || !PLAYABLE_ACTIONS.includes(action))
        return false;
    if (action === 'weapon' && !hasWeaponSkill(f.beast))
        return false;
    if (f.energy < actionCost(f.beast, action) || shieldSkillBlocked(f.beast, action, b.tactics?.allies[id]))
        return false;
    return action === 'skill' ? f.cooldown === 0 : isExtra(action) ? extraCooldown(f, action) === 0 : true;
}
// Enemy selects a target and a legal action from the same public pre-round snapshot.
// A fallen target is retargeted to a surviving ally without granting another attack.
export function duoEnemyPlan(b: Battle): {
    target: BeastId;
    action: PlayableAction;
} {
    const live = b.team.filter(f => f.hp > 0);
    if (!live.length)
        return { target: b.activeId, action: 'attack' };
    const own = b.tactics?.enemy ?? emptyCombat();
    const role = combatRole(b.enemy);
    const scored = live.map(f => {
        const view = sync(b, b.team, f.id), action = plannedEnemyAction(view);
        const move = isInnate(action) ? beastMoves(b.enemy)[action] : undefined;
        const target = b.tactics?.allies[f.id] ?? emptyCombat();
        const reaction = selectReaction(move?.reaction, target);
        const power = move ? situationalPower(move, target, f.hp, f.beast.hp, !!reaction) * (action === 'skill' ? 1.35 / 1.65 : 1) : 1;
        const n = power > 0 ? damage(b.enemy, { ...f.beast, defense: f.beast.defense * (1 - (reaction?.armor ?? 0)) }, power, !!move) * (reaction?.multiplier ?? 1) * (own.weak ? .8 : 1) * (target.vulnerable ? VULNERABLE_FACTOR : 1) * (firstHitBonus(passiveSpecies(b.enemy), own.used, target)?.factor ?? 1) : 0;
        const hit = Math.max(0, n - Math.min(target.shield, n * (1 - (move?.pierce ?? 0))));
        const kill = hit >= f.hp ? b.enemy.attack * 3 : 0;
        const threat = f.beast.attack * (role === 'controller' || role === 'tank' ? .40 : .15);
        const score = Math.min(f.hp, hit) + kill + threat + (role === 'assassin' ? (1 - f.hp / f.beast.hp) * b.enemy.attack : 0) + (reaction ? b.enemy.attack * .4 : 0);
        return { target: f.id, action, score };
    });
    scored.sort((a, c) => c.score - a.score);
    return { target: scored[0].target, action: scored[0].action };
}
// One initiative snapshot is shared by the resolver and the round preview.
export type DuoInitiativeEntry = {
    id: BeastId | null;
    beast: Beast;
    action: PlayableAction;
    speed: number;
    index: number;
};
export function duoInitiative(b: Battle, plan: DuoPlan, intent = duoEnemyPlan(b)) {
    const living = b.team.filter(f => f.hp > 0);
    const entries: DuoInitiativeEntry[] = living.flatMap((f, index) => {
        const action = b.tactics?.allies[f.id]?.freeze ? 'attack' : plan[f.id];
        return action && legalDuoAction(b, f.id, action) ? [{ id: f.id, beast: f.beast, action, speed: statusSpeed(f.beast, b.tactics?.allies[f.id]), index }] : [];
    });
    const enemy: DuoInitiativeEntry = { id: null, beast: b.enemy, action: intent.action, speed: statusSpeed(b.enemy, b.tactics?.enemy), index: living.length };
    entries.push(enemy);
    const preferred = b.initiativeTie ?? 'enemy';
    const tied = entries.some(entry => entry.id !== null && entry.speed === enemy.speed);
    const complete = living.length > 0 && entries.length === living.length + 1 && Object.keys(plan).every(id => living.some(f => f.id === id));
    entries.sort((a, c) => c.speed - a.speed || ((a.id === null) !== (c.id === null) ? ((a.id === null) === (preferred === 'enemy') ? -1 : 1) : a.index - c.index));
    return { entries, preferred, tied, complete, intent };
}
// Two former switching passives need a live trigger when reserves no longer exist.
function duoSupportPassive(actor: Unit, partner: Unit | undefined, lines: string[]) {
    if (!actor.hp || actor.s.used)
        return;
    const recipient = partner?.hp ? partner : actor;
    if (passiveSpecies(actor.beast) === 'gale' && recipient.energy < MAX_ENERGY && !recipient.bonusEnergy) {
        grantBonusEnergy(recipient);
        actor.s.used = true;
        passive(actor, lines);
        lines.push(`${recipient.beast.name}: +1 энергия от Попутного ветра.`);
    }
    else if (passiveSpecies(actor.beast) === 'glacier' && (recipient.s.haste ?? 0) < 3) {
        recipient.s.haste = 3;
        actor.s.used = true;
        passive(actor, lines);
        lines.push(`${recipient.beast.name}: ускорение от Северного крыла.`);
    }
}
export function resolveDuoRound(b: Battle, plan: DuoPlan, observer?: VisualObserver): Battle {
    const living = b.team.filter(f => f.hp > 0);
    // A frozen slot is ready without player input. begin() consumes the freeze and emits its skip.
    plan = { ...plan };
    for (const f of living)
        if (b.tactics?.allies[f.id]?.freeze)
            plan[f.id] = 'attack';
    if (!b.duo || b.status !== 'active' || !living.length || living.some(f => !plan[f.id] || !legalDuoAction(b, f.id, plan[f.id]!)) || Object.keys(plan).some(id => !living.some(f => f.id === id)))
        return b;
    const intent = duoEnemyPlan(b), t = copyTactics(b), lines: string[] = [];
    const boss = bossState(b), kind = bossKind(b.enemy);
    let bossActed = false, echoDamage = 0;
    let team = tick(b.team);
    const allies = new Map<BeastId, Unit>(team.map(f => [f.id, { beast: f.beast, hp: f.hp, energy: f.energy, s: t.allies[f.id]!, guard: false, reserved: f.hp ? actionCost(f.beast, plan[f.id]!) : 0 }]));
    const e: Unit = { beast: b.enemy, hp: b.enemyHp, energy: t.enemyEnergy, s: t.enemy, guard: false, reserved: boss?.ready ? 0 : actionCost(b.enemy, intent.action) };
    for (const state of [...Object.values(t.allies), t.enemy])
        state.guarded = false;
    for (const k of ['skill', 'heavy', 'ward'] as const) {
        const n = (t.enemyCd[k] ?? 0) - 1;
        if (n > 0)
            t.enemyCd[k] = n;
        else
            delete t.enemyCd[k];
    }
    const { entries, preferred, tied } = duoInitiative(b, plan, intent);
    const order = entries.map(entry => ({ ...entry, unit: entry.id === null ? e : allies.get(entry.id)! }));
    lines.push(`Инициатива: ${order.map(x => x.unit.beast.name).join(' → ')}.`);
    let first = true;
    const revivedThisRound = new Set<BeastId>();
    for (const entry of order) {
        if (!e.hp || ![...allies.values()].some(u => u.hp > 0))
            break;
        if (!entry.unit.hp || (entry.id !== null && revivedThisRound.has(entry.id)))
            continue;
        const id = entry.id ?? (boss?.ready ? living.find(f => allies.get(f.id)?.hp)?.id : allies.get(intent.target)?.hp ? intent.target : living.find(f => allies.get(f.id)?.hp)?.id);
        if (!id)
            break;
        const a = allies.get(id)!, side = entry.id === null ? 'enemy' : 'ally';
        const actor = entry.unit, target = side === 'ally' ? e : a;
        const old = phaseValues(a, e), start = first ? 0 : lines.length;
        let revivedAllyId: BeastId | undefined;
        first = false;
        const turnEffects: TurnEffect[] = [], events: SkillVisualEvents = { pierced: 0, drained: 0, guarded: false };
        const allowed = begin(actor, lines, turnEffects, false);
        if (side === 'enemy' && boss?.ready && kind) {
            actor.reserved = 0;
            const rule = BOSS_RULES[kind];
            if (!allowed || b.enemyHp - e.hp >= bossInterruptDamage(e.beast)) {
                lines.push(`${rule.title}: подготовка сорвана!`);
                finish(e);
                if (observer)
                    reportPhase(phase => observer({ ...phase, title: `${rule.title}: сорвано`, bossBurst: { kind, stage: boss.phase, followup: false, interrupted: true }, allyId: id, allies: Object.fromEntries([...allies].map(([key, u]) => [key, { hp: u.hp, energy: u.energy, combat: { ...u.s } }])) }), side, 'skip', a, e, old, lines.slice(start), turnEffects, events);
            }
            else {
                lines.push(`${rule.title}: удар по отряду!`);
                let firstHit = true;
                for (const [key, victim] of allies) {
                    if (!victim.hp || !e.hp)
                        continue;
                    const prior = firstHit && key === id ? old : phaseValues(victim, e);
                    const lineStart = firstHit ? start : lines.length;
                    const event: SkillVisualEvents = { pierced: 0, drained: 0, guarded: false };
                    const power = rule.power + (boss.phase - 1) * .10;
                    direct(e, victim, damage(e.beast, victim.beast, power, true) + (kind === 'noctyl' ? boss.echo : 0), kind === 'aether' ? .30 : 0, lines, event);
                    if (victim.hp && e.hp) {
                        if (kind === 'thorn' && victim.s.thornMark) {
                            delete victim.s.thornMark;
                            applyEffect(victim, 'bleed', 2, lines);
                        }
                        if (kind === 'cordis' || kind === 'star')
                            drainEnergy(victim, 1, lines, event);
                        if (kind === 'star' && boss.phase === 3)
                            applyEffect(victim, 'weak', 1, lines);
                        if (kind === 'noctyl')
                            applyEffect(victim, 'vulnerable', 1, lines);
                    }
                    if (observer)
                        reportPhase(phase => observer({ ...phase, title: rule.title, bossBurst: { kind, stage: boss.phase, followup: !firstHit, interrupted: false }, allyId: key, allies: Object.fromEntries([...allies].map(([key, u]) => [key, { hp: u.hp, energy: u.energy, combat: { ...u.s } }])) }), side, 'heavy', victim, e, prior, lines.slice(lineStart), firstHit ? turnEffects : [], event);
                    firstHit = false;
                }
                finish(e);
            }
            continue;
        }
        if (allowed) {
            const beforeEnemyHp = e.hp;
            execute(actor, target, entry.action, lines, side === 'enemy', events, DUO_ATTACK_ENERGY);
            if (side === 'enemy') {
                bossActed = kind !== 'thorn';
                if (kind === 'thorn' && boss && target.hp && (entry.action === 'attack' || (isInnate(entry.action) && beastMoves(actor.beast)[entry.action].power > 0))) {
                    bossActed = true;
                    applyMark(target.s, 'thornMark');
                    lines.push(`${target.beast.name}: Терновая метка Коронника.`);
                }
            }
            else
                echoDamage = Math.max(echoDamage, beforeEnemyHp - e.hp);
            const partner = entry.id ? [...allies].find(([key, u]) => key !== entry.id && u.hp > 0)?.[1] : undefined;
            duoSupportPassive(actor, partner, lines);
            if (entry.id && actor.hp && actor.beast.id === 'dawnstag' && !actor.beast.trial && entry.action === 'ward' && !actor.s.used) {
                const fallen = [...allies].find(([key, u]) => key !== entry.id && u.hp === 0 && b.deployed.includes(key));
                if (fallen) {
                    const [key, u] = fallen;
                    actor.s.used = true;
                    const clean = revivedCombat(u.s);
                    u.s = clean;
                    t.allies[key] = clean;
                    revivedThisRound.add(key);
                    revivedAllyId = key;
                    u.hp = revivedHp(u.beast, .30);
                    u.energy = 0;
                    u.reserved = 0;
                    u.guard = false;
                    passive(actor, lines);
                    lines.push(`${u.beast.name}: воскрешение, ${u.hp} HP.`);
                }
            }
            if (entry.id) {
                const f = team.find(x => x.id === id)!;
                if (entry.action === 'skill')
                    team = replace(team, { ...f, cooldown: innateCooldown(f.beast, 'skill') });
                else if (isExtra(entry.action))
                    team = replace(team, { ...f, extraCooldowns: { ...f.extraCooldowns, [entry.action]: skillRule(f.beast, entry.action).cd } });
            }
            else if (isInnate(entry.action))
                t.enemyCd[entry.action] = innateCooldown(e.beast, entry.action);
        }
        else {
            actor.reserved = 0;
            finish(actor);
        }
        if (observer)
            reportPhase(phase => observer({ ...phase, ...(revivedAllyId ? { revivedAllyId } : {}), allyId: id, allies: Object.fromEntries([...allies].map(([key, u]) => [key, { hp: u.hp, energy: u.energy, combat: { ...u.s } }])) }), side, allowed ? entry.action : 'skip', a, e, old, lines.slice(start), turnEffects, events);
    }
    // A direct victory/defeat ends combat immediately. Otherwise every living
    // unit ticks once, including frozen units and statuses applied this round.
    // Resolve the entire end-round batch before deciding the winner.
    if (e.hp && [...allies.values()].some(u => u.hp > 0)) {
        const emitPeriodic = (side: VisualPhase['side'], id: BeastId, a: Unit, unit: Unit) => {
            const old = phaseValues(a, e), start = lines.length, effects: TurnEffect[] = [];
            periodic(unit, lines, effects);
            if (observer && lines.length > start)
                reportPhase(phase => observer({ ...phase, endRound: true, title: 'Конец раунда · ' + unit.beast.name, allyId: id, allies: Object.fromEntries([...allies].map(([key, u]) => [key, { hp: u.hp, energy: u.energy, combat: { ...u.s } }])) }), side, 'skip', a, e, old, lines.slice(start), effects, { pierced: 0, drained: 0, guarded: false });
        };
        for (const [id, u] of allies)
            if (u.hp)
                emitPeriodic('ally', id, u, u);
        const [id, a] = [...allies].find(([, u]) => u.hp > 0) ?? [...allies][0];
        emitPeriodic('enemy', id, a, e);
    }
    for (const [id, u] of allies) {
        u.s.guarded = false;
        tickShield(u.s, u.beast.name, lines);
        tickNewStatuses(u.s);
        if (!u.hp) {
            u.s.shield = 0;
            delete u.s.shieldRounds;
        }
        const f = team.find(x => x.id === id)!;
        if (f.hp > 0 && !u.hp)
            lines.push(`${u.beast.name} больше не может сражаться.`);
        team = replace(team, { ...f, hp: u.hp, energy: u.energy });
    }
    e.s.guarded = false;
    tickShield(e.s, e.beast.name, lines);
    tickNewStatuses(e.s);
    t.enemyEnergy = e.energy;
    const survivor = team.find(f => f.hp > 0), status: Battle['status'] = !survivor ? 'defeat' : !e.hp ? 'victory' : 'active';
    if (!e.hp) {
        e.s.shield = 0;
        delete e.s.shieldRounds;
    }
    const nextBoss = boss && status === 'active' ? advanceBoss(b, boss, plan, e.hp, bossActed, echoDamage) : undefined;
    if (nextBoss && kind) {
        if (nextBoss.phase > boss!.phase)
            lines.push(`${e.beast.name}: фаза ${nextBoss.phase}/3.`);
        if (nextBoss.ready)
            lines.push(`ВНИМАНИЕ: ${BOSS_RULES[kind].title} в следующем раунде. Срыв: ${bossInterruptDamage(e.beast)} HP урона или заморозка.`);
    }
    if (status === 'victory')
        lines.push('Противник повержен!');
    if (status === 'defeat')
        lines.push('Отряд повержен.');
    const { boss: _previousBoss, ...battleWithoutBoss } = b;
    return sync({ ...battleWithoutBoss, ...(nextBoss ? { boss: nextBoss } : {}), ...(tied ? { initiativeTie: preferred === 'enemy' ? 'ally' : 'enemy' } : {}), tactics: t, deployed: [...new Set([...b.deployed, ...revivedThisRound])], enemyHp: e.hp, turn: status === 'victory' ? b.turn : b.turn + 1, status, lastAction: plan[b.activeId] ?? 'attack', log: [...b.log, ...lines].slice(-100) }, team, survivor?.id ?? b.activeId);
}
export function act(b: Battle, action: Action, observer?: VisualObserver): Battle {
    if (b.duo || action === 'guard' || !PLAYABLE_ACTIONS.includes(action) || b.status !== 'active' || b.allyHp === 0 || (action === 'skill' && (b.energy < SKILL_COST || b.cooldown > 0)))
        return b;
    const before = b.team.find(f => f.id === b.activeId)!;
    if (shieldSkillBlocked(before.beast, action, b.tactics?.allies[b.activeId]))
        return b;
    if (action === 'weapon' && !hasWeaponSkill(before.beast))
        return b;
    if (isExtra(action) && (before.energy < skillRule(before.beast, action).cost || extraCooldown(before, action) > 0))
        return b;
    return resolveRound(b, tick(b.team), b.activeId, action, copyTactics(b), [], observer);
}
export function switchBeast(b: Battle, id: BeastId, observer?: VisualObserver): Battle {
    const target = b.team.find(x => x.id === id);
    if (b.duo || b.status !== 'active' || !target || target.hp === 0 || id === b.activeId)
        return b;
    const t = copyTactics(b), out = t.allies[b.activeId]!, inc = t.allies[id]!;
    out.shield = 0;
    delete out.shieldRounds;
    if (b.activeId === 'frost')
        out.count = 0;
    const lines = [`${target.beast.name} выходит на поле.`];
    b = { ...b, deployed: [...new Set([...b.deployed, id])] };
    const priorShield = inc.shield;
    let incomingEnergy = target.energy;
    const reportSwitch = () => observer?.({ side: 'ally', action: 'switch', log: [...lines], element: target.beast.element, title: `${target.beast.name} выходит на поле`, attack: false, allyDelta: 0, enemyDelta: 0, allyShieldDelta: inc.shield - priorShield, enemyShieldDelta: 0, passives: lines.filter(x => x.startsWith('✦ ')).map(x => x.slice(2)), allyHp: target.hp, enemyHp: b.enemyHp, allyEnergy: incomingEnergy, enemyEnergy: t.enemyEnergy, allyCombat: { ...inc }, enemyCombat: { ...t.enemy } });
    if (b.allyHp === 0) {
        reportSwitch();
        return sync({ ...b, tactics: t, lastAction: 'switch', log: [...b.log, ...lines].slice(-100) }, b.team, id);
    }
    if (b.activeId === 'glacier' && !out.used) {
        out.used = true;
        inc.haste = 3;
        lines.push('✦ Северное крыло: ускорение входящего союзника.');
    }
    if (b.activeId === 'gale' && !out.used) {
        out.used = true;
        // A voluntary swap always consumes the round in COMBAT 2.1.
        const boosted = { ...target, energy: Math.min(MAX_ENERGY, target.energy + 1) };
        b = { ...b, team: replace(b.team, boosted) };
        incomingEnergy = boosted.energy;
        lines.push('✦ Попутный ветер: +1 энергия входящему союзнику.');
    }
    reportSwitch();
    return resolveRound(b, tick(b.team), id, 'switch', t, lines, observer);
}
