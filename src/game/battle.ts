import { firstHitBonus, VULNERABLE_FACTOR } from './statusSynergies.ts';
import { type ValleyBeastId, VALLEY_BEASTS } from "./valleyBeasts.ts";
import { type Loadout, eligibleLoadout, weaponSkill, type Equipment, type GearUpgrades, withGear, baseLoadout } from "./equipment.ts";
import { type BeastTalentRanks, talentAdjustedBeast, beastTalentRanks } from "./beastTalents.ts";
import { type SkillMastery, masteredCooldown, masteryAdjustedBeast, masteredMove } from "./skillMastery.ts";
import { type TowerTrialId, type TowerTrial, towerTrial } from "./towerTrials.ts";
import { MOVES, type Innate, type CombatState, isInnate, type Tactics, PASSIVES, emptyCombat } from "./tactics.ts";
import { type BossState, bossKind } from "./bossMechanics.ts";
import { type Progress, beastExperience } from "./battleRewards.ts";
import { BEAST_LEVEL_MAX, effectiveLevel, developmentCap, trialLevel } from './progression.ts';
import { roleGrowth, combatRole } from "./combatRoles.ts";
import { type SummonerBonus } from "./summoner.ts";
import { passiveSpecies } from "./battleStatuses.ts";
import { damage, situationalPower } from "./battleMath.ts";
import { selectReaction } from "./combatCombos.ts";
export { WINS, combatDamage, multiplier, damage, situationalPower } from "./battleMath.ts";
export { type DuoPlan, legalDuoAction, duoEnemyPlan, type DuoInitiativeEntry, duoInitiative, resolveDuoRound, act, switchBeast } from "./battleRounds.ts";
export { XP_REWARDS, type Progress, beastExperience, initialProgress, captureResult, claimVictory } from "./battleRewards.ts";
export { MOVES, PASSIVES, combatLabels } from './tactics.ts';
export type Element = 'water' | 'nature' | 'fire' | 'lightning' | 'earth' | 'air';
export type ExtraSkill = 'heavy' | 'ward' | 'weapon';
// 'guard' is retained only for historical saves and presentation assets.
export type PlayableAction = 'attack' | 'skill' | ExtraSkill;
export type Action = PlayableAction | 'guard';
export type BeastId = 'aqua' | 'moss' | 'ember' | 'wisp' | 'sentinel' | 'spark' | 'stone' | 'gale' | 'fern' | 'moon' | 'obsidian' | 'storm' | 'frost' | 'glacier' | 'cinder' | 'basalt' | 'thorn' | 'ray' | 'tide' | 'phoenix' | 'quartz' | 'harpy' | 'scarab' | 'leviathan' | 'eclipse' | 'iron' | 'aether' | ValleyBeastId;
export type EnemyId = 'moss' | 'ember' | 'wisp' | 'sentinel' | 'spark' | 'stone' | 'gale' | 'fern' | 'moon' | 'obsidian' | 'storm' | 'frost' | 'glacier' | 'cinder' | 'basalt' | 'thorn' | 'ray' | 'tide' | 'phoenix' | 'quartz' | 'harpy' | 'scarab' | 'leviathan' | 'eclipse' | 'iron' | 'aether' | ValleyBeastId;
export type Beast = {
    id: string;
    name: string;
    element: Element;
    hp: number;
    attack: number;
    defense: number;
    speed: number;
    level: number;
    rarity: string;
    gear?: Loadout;
    talentRanks?: BeastTalentRanks;
    skillMastery?: SkillMastery;
    trial?: TowerTrialId;
};
export const ALLY: Beast = { id: 'aqua', name: 'Лазурный дух', element: 'water', hp: 84, attack: 16, defense: 5, speed: 95, level: 1, rarity: 'Обычный' };
export const ENEMIES: Record<EnemyId, Beast> = {
    moss: { id: 'moss', name: 'Моховой лис', element: 'nature', hp: 55, attack: 12, defense: 4, speed: 100, level: 1, rarity: 'Необычный' },
    ember: { id: 'ember', name: 'Пепельный волк', element: 'fire', hp: 86, attack: 19, defense: 7, speed: 110, level: 2, rarity: 'Редкий' },
    wisp: { id: 'wisp', name: 'Рунный дух', element: 'fire', hp: 100, attack: 22, defense: 8, speed: 90, level: 3, rarity: 'Редкий' },
    sentinel: { id: 'sentinel', name: 'Кристальный дозорный', element: 'water', hp: 126, attack: 25, defense: 10, speed: 65, level: 4, rarity: 'Эпический' },
    spark: { id: 'spark', name: 'Грозовой хорёк', element: 'lightning', hp: 96, attack: 24, defense: 7, speed: 140, level: 3, rarity: 'Редкий' },
    stone: { id: 'stone', name: 'Каменный барс', element: 'earth', hp: 125, attack: 22, defense: 12, speed: 90, level: 4, rarity: 'Редкий' },
    gale: { id: 'gale', name: 'Ветряной лис', element: 'air', hp: 108, attack: 27, defense: 8, speed: 135, level: 4, rarity: 'Редкий' },
    fern: { id: 'fern', name: 'Папоротниковый хранитель', element: 'nature', hp: 145, attack: 29, defense: 13, speed: 75, level: 5, rarity: 'Редкий' },
    moon: { id: 'moon', name: 'Лунный шакал', element: 'air', hp: 158, attack: 34, defense: 11, speed: 130, level: 6, rarity: 'Эпический' },
    obsidian: { id: 'obsidian', name: 'Обсидиановый страж', element: 'earth', hp: 176, attack: 32, defense: 17, speed: 55, level: 7, rarity: 'Эпический' },
    storm: { id: 'storm', name: 'Буревой василиск', element: 'lightning', hp: 184, attack: 37, defense: 14, speed: 110, level: 8, rarity: 'Эпический' },
    frost: { id: 'frost', name: 'Ледяная рысь', element: 'water', hp: 210, attack: 41, defense: 17, speed: 120, level: 9, rarity: 'Эпический' },
    glacier: { id: 'glacier', name: 'Снежный грифон', element: 'air', hp: 225, attack: 44, defense: 18, speed: 115, level: 10, rarity: 'Эпический' },
    cinder: { id: 'cinder', name: 'Лавовая саламандра', element: 'fire', hp: 245, attack: 48, defense: 20, speed: 85, level: 11, rarity: 'Эпический' },
    thorn: { id: 'thorn', name: 'Терновый олень', element: 'nature', hp: 284, attack: 51, defense: 23, speed: 100, level: 13, rarity: 'Эпический' },
    ray: { id: 'ray', name: 'Громовая манта', element: 'lightning', hp: 295, attack: 55, defense: 22, speed: 125, level: 14, rarity: 'Эпический' },
    tide: { id: 'tide', name: 'Приливная черепаха', element: 'water', hp: 340, attack: 54, defense: 30, speed: 45, level: 15, rarity: 'Легендарный' },
    phoenix: { id: 'phoenix', name: 'Пепельный феникс', element: 'fire', hp: 315, attack: 62, defense: 24, speed: 115, level: 16, rarity: 'Легендарный' },
    quartz: { id: 'quartz', name: 'Кварцевый носорог', element: 'earth', hp: 350, attack: 65, defense: 32, speed: 60, level: 17, rarity: 'Легендарный' },
    harpy: { id: 'harpy', name: 'Штормовая гарпия', element: 'air', hp: 325, attack: 70, defense: 26, speed: 145, level: 18, rarity: 'Эпический' },
    scarab: { id: 'scarab', name: 'Грозовой скарабей', element: 'lightning', hp: 370, attack: 72, defense: 31, speed: 105, level: 19, rarity: 'Легендарный' },
    leviathan: { id: 'leviathan', name: 'Глубинный левиафан', element: 'water', hp: 400, attack: 75, defense: 33, speed: 80, level: 20, rarity: 'Легендарный' },
    eclipse: { id: 'eclipse', name: 'Сумеречный сфинкс', element: 'air', hp: 415, attack: 77, defense: 32, speed: 105, level: 21, rarity: 'Легендарный' },
    aether: { id: 'aether', name: 'Аэрион, хранитель печатей', element: 'air', hp: 560, attack: 86, defense: 38, speed: 110, level: 24, rarity: 'Мифический' },
    iron: { id: 'iron', name: 'Железный минотавр', element: 'earth', hp: 445, attack: 79, defense: 37, speed: 75, level: 22, rarity: 'Легендарный' },
    basalt: { id: 'basalt', name: 'Базальтовый дракон', element: 'earth', hp: 270, attack: 49, defense: 24, speed: 65, level: 12, rarity: 'Легендарный' },
    ...VALLEY_BEASTS,
};
export const BEASTS: Record<BeastId, Beast> = { aqua: ALLY, ...ENEMIES };
export const SKILL_NAMES: Record<Element, string> = { water: 'Лазурная волна', nature: 'Лесной импульс', fire: 'Пламенный клык', lightning: 'Грозовой разряд', earth: 'Каменный удар', air: 'Режущий вихрь' };
export function toggleTeam(team: BeastId[], id: BeastId, cards: readonly string[]): BeastId[] {
    if (!cards.includes(id))
        return team;
    if (team.includes(id))
        return team.length > 1 ? team.filter(x => x !== id) : team;
    return team.length < 3 ? [...team, id] : team;
}
export const SQUAD_LIMIT = 2;
export function normalizeSquad(team: readonly BeastId[]): BeastId[] { return [...new Set(team)].slice(0, SQUAD_LIMIT); }
export function toggleSquad(team: BeastId[], id: BeastId, cards: readonly string[]): BeastId[] {
    const roster = normalizeSquad(team);
    if (!cards.includes(id))
        return roster;
    if (roster.includes(id))
        return roster.length > 1 ? roster.filter(x => x !== id) : roster;
    return roster.length < SQUAD_LIMIT ? [...roster, id] : roster;
}
// Atomic roster replacement from the squad workspace. No intermediate empty team.
export function replaceSquadMember(team: readonly BeastId[], slot: number, id: BeastId, cards: readonly string[]): BeastId[] {
    const roster = normalizeSquad(team);
    if (!Number.isInteger(slot) || slot < 0 || slot >= SQUAD_LIMIT || slot > roster.length || !cards.includes(id) || roster.includes(id))
        return roster;
    if (slot === roster.length)
        return [...roster, id];
    return roster.map((member, index) => index === slot ? id : member);
}
export function leadTeam(team: BeastId[], id: BeastId): BeastId[] { return team.includes(id) && team[0] !== id ? [id, ...team.filter(x => x !== id)] : team; }
export const ELEMENT_NAMES: Record<Element, string> = { water: 'Вода', nature: 'Природа', fire: 'Огонь', lightning: 'Молния', earth: 'Земля', air: 'Воздух' };
// Each element wins twice, loses twice, and is neutral against the remaining element and itself.
export const MAX_ENERGY = 4;
export const START_ENERGY = 2;
export const DUO_ATTACK_ENERGY = 3;
export const SHIELD_ROUNDS = 2;
export const SHIELD_LOCK = 4;
export const shieldFraction = (fraction: number) => Math.min(.25, fraction);
export const SKILL_COST = 2;
export const SKILL_COOLDOWN = 2;
export const EXTRA_SKILLS = ['heavy', 'ward'] as const;
export const EXTRA_RULES = { heavy: { cost: 3, cd: 3, power: 2.1, guard: false }, ward: { cost: 1, cd: 3, power: .8, guard: false }, weapon: { cost: 2, cd: 2, power: 1.8, guard: false } } as const;
export const extraName = (id: BeastId, skill: ExtraSkill, gear?: Loadout) => skill === 'weapon' ? (weaponSkill(gear)?.name ?? 'Медный рассекатель') : MOVES[id][skill].name;
export const extraCooldown = (f: FighterState, skill: ExtraSkill) => f.extraCooldowns?.[skill] ?? 0;
export function isExtra(action: Action): action is ExtraSkill { return action === 'heavy' || action === 'ward' || action === 'weapon'; }
export const ACTIVE_SKILLS = ['skill', 'heavy', 'ward'] as const;
export const COOLDOWN_SKILLS = ['heavy', 'ward', 'weapon'] as const;
export const hasWeaponSkill = (beast: Beast) => !!weaponSkill(beast.gear);
export const skillRule = (beast: Beast, action: ExtraSkill) => {
    if (action === 'weapon')
        return weaponSkill(beast.gear) ?? EXTRA_RULES.weapon;
    const base = action === 'ward' && beast.id === 'dawnstag' && !beast.trial ? { ...EXTRA_RULES.ward, cost: 3, cd: 4 } : action === 'ward' && beastMoves(beast).ward.shield ? { ...EXTRA_RULES.ward, cost: 2, cd: 4 } : action === 'ward' && beast.trial ? { ...EXTRA_RULES.ward, cd: 2 } : EXTRA_RULES[action];
    return { ...base, cd: masteredCooldown(beast, action, base.cd) };
};
export const innateCooldown = (beast: Beast, action: Innate) => action === 'skill' ? masteredCooldown(beast, action, SKILL_COOLDOWN) : skillRule(beast, action).cd;
export const canCreateShield = (s?: CombatState) => !s?.shield && !(s?.shieldLock ?? 0);
export const shieldSkillBlocked = (beast: Beast, action: Action, state?: CombatState) => isInnate(action) && !!beastMoves(beast)[action].shield && !beastMoves(beast)[action].power && !canCreateShield(state);
export type Health = Partial<Record<BeastId, number>>;
export type FighterState = {
    id: BeastId;
    beast: Beast;
    hp: number;
    energy: number;
    cooldown: number;
    extraCooldowns?: Partial<Record<ExtraSkill, number>>;
};
export type Battle = {
    duo?: true;
    encounterBalance?: 28;
    boss?: BossState;
    captureRoll?: number;
    lootRoll?: number;
    team: FighterState[];
    deployed: BeastId[];
    activeId: BeastId;
    ally: Beast;
    enemy: Beast;
    allyHp: number;
    enemyHp: number;
    energy: number;
    cooldown: number;
    turn: number;
    status: 'active' | 'victory' | 'defeat';
    log: string[];
    initiativeTie?: 'ally' | 'enemy';
    lastAction: Action | 'switch' | null;
    tactics?: Tactics;
};
// Captured beasts start at their fixed encounter level. The stored native XP seed
// stays linear for compatibility with the reward ledger; earned XP uses a rising cost.
export function levelProgress(xp: number, startLevel = 1) {
    let level = startLevel, remaining = Math.max(0, xp), required = 40 + 20 * (level - 1);
    while (remaining >= required) {
        remaining -= required;
        level++;
        required = 40 + 20 * (level - 1);
    }
    return { level, remaining, required };
}
export function beastLevelProgress(id: BeastId, xp: number | Progress) {
    const native = typeof xp === 'number' ? 1 : BEASTS[id].level;
    return effectiveLevel(beastExperience(id, xp) - (native - 1) * 40, native, typeof xp === "number" ? BEAST_LEVEL_MAX : developmentCap(xp));
}
// Previously purchased ranks remain earned even while an old save is level-gated.
export function earnedDevelopmentLevel(id: BeastId, progress: Progress): number {
    const native = BEASTS[id].level;
    const oldXp = (progress.beastXp[id] ?? 0) - (native - 1) * 40;
    return Math.max(beastLevelProgress(id, progress).level, levelProgress(oldXp, native).level);
}
export function scaledBeast(id: BeastId, xp: number | Progress): Beast {
    const level = beastLevelProgress(id, xp).level;
    const base = BEASTS[id];
    const growth = roleGrowth(id, level);
    const scaled = { ...base, level, hp: base.hp + growth.hp, attack: base.attack + growth.attack, defense: base.defense + growth.defense, speed: base.speed + Math.floor(Math.max(0, level - base.level) / 4) };
    return typeof xp === "number" ? scaled : masteryAdjustedBeast(talentAdjustedBeast(scaled, beastTalentRanks(xp, id)), xp, id);
}
export function currentHp(id: BeastId, xp: number | Progress, health: Health): number { const max = scaledBeast(id, xp).hp; return Math.max(0, Math.min(max, health[id] ?? max)); }
export function worldCompanion(ids: readonly BeastId[], xp: number | Progress, health: Health): BeastId { return ids.find(id => currentHp(id, xp, health) > 0) ?? ids[0] ?? 'aqua'; }
export function canFight(ids: readonly BeastId[], xp: number | Progress, health: Health): boolean { return ids.some(id => currentHp(id, xp, health) > 0); }
export function restoreHealth(ids: readonly BeastId[], xp: number | Progress, health: Health): Health {
    const next = { ...health };
    for (const id of ids)
        next[id] = scaledBeast(id, xp).hp;
    return next;
}
export function saveHealth(health: Health, b: Battle): Health {
    const next = { ...health };
    for (const f of b.team)
        next[f.id] = f.hp;
    return next;
}
export function sync(b: Battle, team: FighterState[], activeId: BeastId = b.activeId): Battle {
    const f = team.find(x => x.id === activeId)!;
    return { ...b, team, activeId, ally: f.beast, allyHp: f.hp, energy: f.energy, cooldown: f.cooldown };
}
export function createBattle(id: EnemyId, xp: number | Progress = 0, ids: BeastId | readonly BeastId[] = 'aqua', health: Health = {}, equipment: Equipment = {}, upgrades: GearUpgrades = {}, bonus: SummonerBonus = { attack: 0, defense: 0 }): Battle {
    const roster = typeof ids === 'string' ? [ids] : [...new Set(ids)].slice(0, 3);
    if (!roster.length || !canFight(roster, xp, health))
        throw new Error('В команде нет боеспособных зверей');
    const team = roster.map(id => { const base = scaledBeast(id, xp); const loadout = eligibleLoadout(base.level, equipment[id]); const beast = withGear(base, loadout, upgrades); return { id, beast: { ...beast, attack: beast.attack + bonus.attack, defense: beast.defense + bonus.defense, gear: equipment[id] ? baseLoadout(loadout) : undefined }, hp: currentHp(id, xp, health), energy: START_ENERGY, cooldown: 0 }; });
    const active = team.find(f => f.hp > 0)!;
    const enemy = { ...ENEMIES[id] };
    return { team, deployed: [active.id], activeId: active.id, ally: active.beast, allyHp: active.hp, enemy, enemyHp: enemy.hp, energy: active.energy, cooldown: 0, turn: 1, status: 'active', log: [`${enemy.name} вступает в бой. Твой ход!`], lastAction: null };
}
// Two living allies fight on the field from the start. Solo starts remain valid.
export function createDuoBattle(id: EnemyId, xp: number | Progress, ids: readonly BeastId[], health: Health = {}, equipment: Equipment = {}, upgrades: GearUpgrades = {}, bonus: SummonerBonus = { attack: 0, defense: 0 }): Battle {
    const b = createBattle(id, xp, normalizeSquad(ids), health, equipment, upgrades, bonus);
    return { ...b, duo: true, deployed: b.team.filter(f => f.hp > 0).map(f => f.id) };
}
export function selectDuoFighter(b: Battle, id: BeastId): Battle {
    return b.duo && b.status === 'active' && b.team.some(f => f.id === id && f.hp > 0) ? sync(b, b.team, id) : b;
}
export function withTowerTrial(battle: Battle, trial: TowerTrial): Battle {
    if (battle.enemy.id !== trial.enemy)
        throw new Error('Неверный противник испытания');
    const level = trialLevel(trial.zone, trial.level, trial.id), steps = Math.max(0, level - trial.level);
    const enemy = { ...battle.enemy, trial: trial.id, name: trial.name, hp: trial.hp + 6 * steps, attack: trial.attack + 2 * steps, defense: trial.defense + Math.floor(steps * .8), level, speed: TRIAL_SPEEDS[trial.id] + Math.floor(steps / 4) };
    return { ...battle, enemy, enemyHp: enemy.hp, log: [`${trial.name}. Испытание началось.`] };
}
export const beastMoves = (beast: Beast): typeof MOVES[BeastId] => {
    const base = towerTrial(beast.trial)?.moves ?? MOVES[beast.id as BeastId];
    if (!beast.skillMastery || beast.trial)
        return base;
    return { skill: masteredMove(beast, 'skill', base.skill), heavy: masteredMove(beast, 'heavy', base.heavy), ward: masteredMove(beast, 'ward', base.ward) };
};
export const beastPassive = (beast: Beast) => towerTrial(beast.trial)?.passive ?? PASSIVES[beast.id as BeastId];
// Trial profiles are independent of their underlying collectible species.
export const TRIAL_SPEEDS: Record<TowerTrialId, number> = {
    'elite-grove': 135, 'elite-ridge': 70, thornwarden: 80, 'echo-prism-warden': 85, 'echo-canal-warden': 110,
    'echo-belfry-warden': 125, 'echo-strata-warden': 65, 'echo-cordis': 85,
    'echo-garden-warden': 90, 'echo-mirror-warden': 115, 'echo-resonator-warden': 70,
    'echo-silent-warden': 130, 'echo-noctyl': 120,
    'star-root': 100, 'star-tide': 65, 'star-storm': 112, 'star-crystal': 65, 'star-eclipse': 108, 'star-flame': 116, 'star-iron': 80, 'star-depth': 85, 'star-dawn': 98, 'star-crown': 115,
};
export const PLAYABLE_ACTIONS: readonly PlayableAction[] = ['attack', 'skill', 'heavy', 'ward', 'weapon'];
export const actionCost = (beast: Beast, action: PlayableAction) => action === 'skill' ? SKILL_COST : isExtra(action) ? skillRule(beast, action).cost : 0;
// Snapshot modifiers are evaluated before either action; initiative never changes mid-round.
export function effectiveSpeed(beast: Beast, modifier = 0): number {
    return Math.max(1, Math.round(beast.speed * (1 + modifier)));
}
export function statusSpeed(beast: Beast, s?: CombatState): number { return effectiveSpeed(beast, (s?.haste ? .20 : 0) - (s?.slow ? .25 : 0) - (s?.chill ? .15 : 0)); }
export function initiativeOrder(b: Battle) {
    const speed = statusSpeed(b.ally, b.tactics?.allies[b.activeId]) - statusSpeed(b.enemy, b.tactics?.enemy);
    const tied = speed === 0;
    const first = speed > 0 ? 'ally' : speed < 0 ? 'enemy' : b.initiativeTie ?? 'enemy';
    const second = first === 'ally' ? 'enemy' : 'ally';
    return { first, second, tied, nextTie: tied ? second : b.initiativeTie } as const;
}
export function enemyIntent(turn: number) { return turn % 3 === 0 ? 'skill' : 'attack'; }
export function tick(team: FighterState[]): FighterState[] {
    return team.map(f => {
        const next = { ...f, cooldown: Math.max(0, f.cooldown - 1) };
        if (f.extraCooldowns) {
            const cds: Partial<Record<ExtraSkill, number>> = {};
            for (const k of COOLDOWN_SKILLS) {
                const n = extraCooldown(f, k) - 1;
                if (n > 0)
                    cds[k] = n;
            }
            if (Object.keys(cds).length)
                next.extraCooldowns = cds;
            else
                delete next.extraCooldowns;
        }
        return next;
    });
}
export function replace(team: FighterState[], f: FighterState): FighterState[] { return team.map(x => x.id === f.id ? f : x); }
export function freshTactics(b: Battle): Tactics { return { allies: Object.fromEntries(b.team.map(f => [f.id, emptyCombat()])), enemy: emptyCombat(), enemyEnergy: START_ENERGY, enemyCd: {} }; }
export function copyTactics(b: Battle): Tactics { const t = b.tactics ?? freshTactics(b); return { allies: Object.fromEntries(b.team.map(f => [f.id, { ...(t.allies[f.id] ?? emptyCombat()) }])), enemy: { ...t.enemy }, enemyEnergy: t.enemyEnergy, enemyCd: { ...t.enemyCd } }; }
// Shared resurrection reset: preserve once-per-battle flags and immunity locks.
export const revivedCombat = (prior: CombatState): CombatState => ({ ...emptyCombat(), used: prior.used, freezeLock: prior.freezeLock, ...(prior.shieldLock ? { shieldLock: prior.shieldLock } : {}) });
export const revivedHp = (beast: Beast, fraction: number) => Math.max(1, Math.min(beast.hp, Math.round(beast.hp * fraction)));
// Low-level helper for explicit resurrection actions.
export function reviveDuoAlly(b: Battle, casterId: BeastId, targetId: BeastId, fraction: number): Battle {
    if (!b.duo || b.status !== 'active' || b.enemyHp <= 0 || casterId === targetId || !Number.isFinite(fraction) || fraction <= 0 || fraction > 1 || !b.team.some(f => f.id === casterId && f.hp > 0))
        return b;
    const target = b.team.find(f => f.id === targetId && f.hp === 0);
    if (!target)
        return b;
    const t = copyTactics(b), prior = t.allies[targetId] ?? emptyCombat();
    // Do not reset one-use passive or protection lockouts; no free energy/CD.
    t.allies[targetId] = revivedCombat(prior);
    const hp = revivedHp(target.beast, fraction);
    const team = replace(b.team, { ...target, hp, energy: 0 });
    const deployed = b.deployed.includes(targetId) ? b.deployed : [...b.deployed, targetId];
    return sync({ ...b, tactics: t, deployed, log: [...b.log, `${target.beast.name}: воскрешение, ${hp} HP.`].slice(-100) }, team);
}
// Select once from the public pre-round state. No reading the player's chosen action.
// First two encounters deliberately teach basics; later foes evaluate their own kit.
export function plannedEnemyAction(b: Battle): PlayableAction {
    const t = b.tactics ?? freshTactics(b), energy = t.enemyEnergy, cd = t.enemyCd, id = passiveSpecies(b.enemy);
    const own = t.enemy, target = t.allies[b.activeId] ?? emptyCombat(), hp = b.enemyHp / b.enemy.hp;
    const legal = (k: Innate) => energy >= actionCost(b.enemy, k) && !cd[k] && !shieldSkillBlocked(b.enemy, k, own);
    if (b.enemy.trial === 'thornwarden') {
        if (hp <= .55 && !own.shield && legal('ward'))
            return 'ward';
        if (!target.weak && legal('skill'))
            return 'skill';
    }
    const trial = towerTrial(b.enemy.trial);
    if (trial && 'tactic' in trial) {
        if (trial.tactic === 'noctyl') {
            if (own.used && hp <= .45 && !own.shield && legal('ward'))
                return 'ward';
            if ((target.shield || own.used && b.energy >= 2) && legal('heavy'))
                return 'heavy';
            if (!target.freezeLock && !target.freeze && legal('skill'))
                return 'skill';
        }
        if (trial.tactic === 'chorus') {
            if (hp <= .58 && !own.shield && legal('ward'))
                return 'ward';
            if (target.shield && legal('heavy'))
                return 'heavy';
            if (b.energy > 0 && legal('skill'))
                return 'skill';
        }
        if (trial.tactic === 'ward' && hp <= .62 && !own.shield && legal('ward'))
            return 'ward';
        if (trial.tactic === 'skill' && legal('skill'))
            return 'skill';
        if (trial.tactic === 'heavy' && legal('heavy'))
            return 'heavy';
    }
    if (id === 'moss' || id === 'ember') {
        if (id === 'moss' && b.turn >= 4 && hp <= .60 && !own.regen && !own.shield && legal('ward'))
            return 'ward';
        if (legal('skill') && (b.turn % 3 === 0 || (id === 'ember' && (hp <= .30 && !own.used || target.thornMark))))
            return 'skill';
        return 'attack';
    }
    const estimate = (power: number, elemental: boolean, pierce = 0, armor = 0, reactionMultiplier = 1) => {
        let n = damage(b.enemy, { ...b.ally, defense: b.ally.defense * (1 - armor) }, power, elemental, false) * reactionMultiplier * (own.weak ? .8 : 1) * (target.vulnerable ? VULNERABLE_FACTOR : 1) * (firstHitBonus(id, own.used, target)?.factor ?? 1) * (own.rage ? 1 + own.rage / 100 : 1) * (id === 'iron' && own.used ? 1.2 : 1);
        return Math.max(0, n - Math.min(target.shield, n * (1 - pierce)));
    };
    const base = estimate(1, false);
    let best: PlayableAction = 'attack', score = Math.min(base, b.allyHp) + (base >= b.allyHp ? b.enemy.attack * 3 : 0) + (energy < MAX_ENERGY ? b.enemy.attack * .18 : 0);
    const consider = (a: PlayableAction, n: number) => {
        if (n > score) {
            best = a;
            score = n;
        }
    };
    for (const k of ['skill', 'heavy', 'ward'] as const) {
        if (!legal(k))
            continue;
        const m = beastMoves(b.enemy)[k], cost = actionCost(b.enemy, k);
        const reaction = selectReaction(m.reaction, target);
        const power = situationalPower(m, target, b.allyHp, b.ally.hp, !!reaction) * (k === 'skill' ? 1.35 / 1.65 : 1) * (id === 'spark' && k === 'heavy' ? 1 + .15 * own.charge : 1);
        const hit = power ? estimate(power, true, m.pierce ?? 0, reaction?.armor, reaction?.multiplier) : 0;
        let value = Math.min(hit, b.allyHp) + (hit >= b.allyHp ? b.enemy.attack * 3 : 0) - cost * b.enemy.attack * .15;
        const missing = b.enemy.hp - b.enemyHp;
        if (m.shield && canCreateShield(own))
            value += Math.max(0, b.enemy.hp * shieldFraction(m.shield) - own.shield) * (hp < .55 ? .95 : .40) * (target.freeze ? .45 : 1);
        if (m.guard)
            value += b.ally.attack * .30;
        if (m.haste && !own.haste && b.enemy.speed <= b.ally.speed)
            value += b.enemy.attack * .45;
        if (m.slow && !target.slow)
            value += b.enemy.attack * .45;
        if (m.rage && !own.rage)
            value += b.enemy.attack * .55;
        if (m.counter && !own.counter)
            value += b.enemy.attack * .65;
        if (m.cleanse && (own.burn || own.bleed || own.weak || own.vulnerable || own.slow || own.wet || own.chill || own.thornMark || own.darkMark))
            value += b.enemy.attack * .65;
        if (m.mark && !target[m.mark])
            value += b.enemy.attack * .12;
        if (reaction?.mark === 'thornMark')
            value += Math.max(0, 3 - target.burn) * b.ally.hp * .05 * .65;
        if (m.heal)
            value += Math.min(missing, b.enemy.hp * m.heal) * .85;
        if (m.effect === 'regen' && !own.regen)
            value += Math.min(missing, b.enemy.hp * .08) * .7;
        if (m.effect === 'burn' || m.effect === 'bleed')
            value += Math.max(0, (m.duration ?? 1) - target[m.effect]) * b.ally.hp * (m.effect === 'burn' ? .05 : .04) * .65;
        if (m.effect === 'weak' && !target.weak)
            value += b.ally.attack * .45;
        if (m.effect === 'vulnerable' && !target.vulnerable)
            value += b.enemy.attack * .4;
        if (m.effect === 'freeze' && !target.freeze && !target.freezeLock)
            value += b.ally.attack * .9;
        if (m.drain && b.energy > 0)
            value += b.enemy.attack * .25;
        if (!own.used && k === 'ward') {
            if (id === 'veilram' && hp < .50)
                value += b.enemy.hp * .04;
            if (id === 'glintnewt' && (own.weak || own.vulnerable))
                value += b.enemy.attack * .55;
            if (id === 'faultmole' && hp < .58 && !own.counter)
                value += b.ally.attack * .45;
        }
        if (id === 'chimeowl' && !own.used && hit > 0 && energy === cost)
            value += b.enemy.attack * .19;
        if (id === 'eclipse' && reaction?.mark === 'darkMark' && hit > 0)
            value += b.enemy.attack * .45;
        if (id === 'iron' && m.guard && !own.used)
            value += b.enemy.attack * .35;
        if (id === 'thorn' && target.weak && hit > 0)
            value += Math.min(missing, hit * .25);
        if (id === 'phoenix' && k === 'ward' && (own.burn || own.bleed))
            value += Math.min(missing, b.enemy.hp * .12) + b.enemy.attack * .35;
        if (id === 'spark')
            value += b.enemy.attack * (own.charge === 2 ? .65 : .20);
        if (id === 'wisp' && !(own.mask & (k === 'skill' ? 1 : k === 'heavy' ? 2 : 4)))
            value += b.enemy.attack * (own.mask === 0 ? .12 : .35);
        if (id === 'frost' && power > 0 && own.count === 1 && !target.freezeLock && !target.freeze)
            value += b.ally.attack * .9;
        if (id === 'fern' && k === 'ward' && !own.ready)
            value += b.ally.attack * .25;
        if (b.duo) {
            const role = combatRole(b.enemy), atk = b.enemy.attack;
            const urgent = b.allyHp <= hit;
            // Profiles bias existing legal-action scoring, not hidden choices.
            if (role === 'tank' && m.shield && canCreateShield(own))
                value += atk * (hp <= .65 ? .55 : .12);
            if (role === 'berserker' && (m.rage && !own.rage || m.effect === 'bleed' && !target.bleed))
                value += atk * .28;
            if (role === 'assassin' && hit > 0 && urgent)
                value += atk * .40;
            if (role === 'mage' && (reaction || m.mark && !target[m.mark]))
                value += atk * .42;
            if (role === 'controller' && (m.slow && !target.slow || m.effect === 'freeze' && !target.freezeLock || m.drain && b.energy > 0))
                value += atk * .40;
            if (role === 'support' && (m.heal && missing > b.enemy.hp * .20 || m.cleanse && (own.burn || own.bleed || own.weak || own.vulnerable || own.wet || own.chill || own.thornMark || own.darkMark)))
                value += atk * .45;
        }
        if (k === 'ward' && !power && hp > .55 && b.turn === 1)
            value *= .7;
        consider(k, value);
    }
    return best;
}
export function actionName(id: BeastId, a: Action, beast?: Beast): string { return a === 'attack' ? 'Обычная атака' : a === 'guard' ? 'Защита' : a === 'weapon' ? 'Навык оружия' : (beast ? beastMoves(beast) : MOVES[id])[a].name; }
export type Unit = {
    beast: Beast;
    hp: number;
    energy: number;
    s: CombatState;
    guard: boolean;
    reserved: number;
    bonusEnergy?: number;
};
// Presentation-only round events. Not stored in saves; the engine remains synchronous.
export type TurnEffect = 'burn' | 'bleed' | 'regen' | 'freeze';
export type SkillVisualEvents = {
    pierced: number;
    drained: number;
    guarded: boolean;
    reaction?: string;
    interaction?: {
        status: keyof CombatState;
        text: string;
    };
};
export type VisualPhase = {
    revivedAllyId?: BeastId;
    bossBurst?: {
        kind: ReturnType<typeof bossKind> & string;
        stage: BossState['phase'];
        followup: boolean;
        interrupted: boolean;
    };
    endRound?: boolean;
    allyId?: BeastId;
    allies?: Partial<Record<BeastId, {
        hp: number;
        energy: number;
        combat: CombatState;
    }>>;
    log?: readonly string[];
    skillEvents?: Readonly<SkillVisualEvents>;
    turnEffects?: readonly TurnEffect[];
    side: 'ally' | 'enemy';
    action: Action | 'switch' | 'skip';
    element: Element;
    title: string;
    attack: boolean;
    allyDelta: number;
    enemyDelta: number;
    allyShieldDelta: number;
    enemyShieldDelta: number;
    passives: string[];
    allyHp: number;
    enemyHp: number;
    allyEnergy: number;
    enemyEnergy: number;
    allyCombat: CombatState;
    enemyCombat: CombatState;
};
export type VisualObserver = (phase: VisualPhase) => void;
export const phaseValues = (a: Unit, e: Unit) => [a.hp, e.hp, a.s.shield, e.s.shield] as const;
export function reportPhase(observer: VisualObserver | undefined, side: VisualPhase['side'], action: VisualPhase['action'], a: Unit, e: Unit, old: ReturnType<typeof phaseValues>, lines: string[], turnEffects: readonly TurnEffect[], skillEvents: SkillVisualEvents) {
    if (!observer)
        return;
    const actor = side === 'ally' ? a : e;
    const id = actor.beast.id as BeastId;
    const move = isInnate(action as Action) ? beastMoves(actor.beast)[action as Innate] : undefined;
    observer({ side, action, log: lines, skillEvents: { ...skillEvents }, turnEffects: [...turnEffects], element: actor.beast.element, title: action === 'skip' ? 'Пропуск действия' : action === 'switch' ? 'Смена зверя' : action === 'weapon' ? extraName(id, 'weapon', actor.beast.gear) : actionName(id, action, actor.beast), attack: action === 'attack' || action === 'weapon' || !!(move && move.power > 0), allyDelta: a.hp - old[0], enemyDelta: e.hp - old[1], allyShieldDelta: a.s.shield - old[2], enemyShieldDelta: e.s.shield - old[3], passives: lines.filter(line => line.startsWith('✦ ')).map(line => line.slice(2)), allyHp: a.hp, enemyHp: e.hp, allyEnergy: a.energy, enemyEnergy: e.energy, allyCombat: { ...a.s }, enemyCombat: { ...e.s } });
}
