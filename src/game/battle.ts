import { masteryAdjustedBeast, masteredMove, masteredCooldown, type SkillMastery, type BeastSkillMastery } from './skillMastery.ts';
import { beastTalentRanks, talentAdjustedBeast, talentPower, type BeastTalentRanks, type BeastTalents } from './beastTalents.ts';
import { advanceBoss, bossKind, bossState, bossInterruptDamage, BOSS_RULES, type BossState } from './bossMechanics.ts';
import { applyMark, clearMarks, tickMarks, selectReaction, MARK_NAMES } from './combatCombos.ts';
import { roleGrowth, combatRole } from './combatRoles.ts';
import { VALLEY_BEASTS, VALLEY_XP, type ValleyBeastId } from './valleyBeasts.ts';
import type { SummonerBonus } from './summoner.ts';
import { captureChance } from './hunting.ts';
import { MOVES, PASSIVES, emptyCombat, isInnate, type CombatState, type Tactics, type Effect, type Innate, type Move } from './tactics.ts';
export { MOVES, PASSIVES, combatLabels } from './tactics.ts';
import { baseLoadout, weaponSkill, weaponTactic, withGear, type Equipment, type Loadout, type GearUpgrades } from './equipment.ts';
import { towerTrial, type TowerTrial, type TowerTrialId } from './towerTrials.ts';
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
export const WINS: Record<Element, readonly Element[]> = { water: ['fire', 'earth'], fire: ['nature', 'air'], nature: ['water', 'lightning'], lightning: ['water', 'air'], earth: ['lightning', 'fire'], air: ['earth', 'nature'] };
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
    const base = action === 'ward' && beastMoves(beast).ward.shield ? { ...EXTRA_RULES.ward, cost: 2, cd: 4 } : action === 'ward' && beast.trial ? { ...EXTRA_RULES.ward, cd: 2 } : EXTRA_RULES[action];
    return { ...base, cd: masteredCooldown(beast, action, base.cd) };
};
export const innateCooldown = (beast: Beast, action: Innate) => action === 'skill' ? masteredCooldown(beast, action, SKILL_COOLDOWN) : skillRule(beast, action).cd;
export const canCreateShield = (s?: CombatState) => !s?.shield && !(s?.shieldLock ?? 0);
export const shieldSkillBlocked = (beast: Beast, action: Action, state?: CombatState) => isInnate(action) && !!beastMoves(beast)[action].shield && !beastMoves(beast)[action].power && !canCreateShield(state);
export function combatDamage(a: Beast, b: Beast, power = 1, elemental = false, guard = false): number { return damage(a, b, power, elemental, guard); }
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
export function multiplier(a: Element, b: Element) { return WINS[a].includes(b) ? 1.5 : WINS[b].includes(a) ? .75 : 1; }
export function damage(a: Beast, b: Beast, power = 1, elemental = false, guard = false) { return Math.max(1, Math.round((a.attack * power - b.defense) * (elemental ? multiplier(a.element, b.element) : 1) * (guard ? .45 : 1))); }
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
    return levelProgress(beastExperience(id, xp) - (native - 1) * 40, native);
}
export function scaledBeast(id: BeastId, xp: number | Progress): Beast {
    const level = beastLevelProgress(id, xp).level;
    const base = BEASTS[id];
    const growth = roleGrowth(id, level);
    const scaled = { ...base, level, hp: base.hp + growth.hp, attack: base.attack + growth.attack, defense: base.defense + growth.defense };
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
function sync(b: Battle, team: FighterState[], activeId: BeastId = b.activeId): Battle {
    const f = team.find(x => x.id === activeId)!;
    return { ...b, team, activeId, ally: f.beast, allyHp: f.hp, energy: f.energy, cooldown: f.cooldown };
}
export function createBattle(id: EnemyId, xp: number | Progress = 0, ids: BeastId | readonly BeastId[] = 'aqua', health: Health = {}, equipment: Equipment = {}, upgrades: GearUpgrades = {}, bonus: SummonerBonus = { attack: 0, defense: 0 }): Battle {
    const roster = typeof ids === 'string' ? [ids] : [...new Set(ids)].slice(0, 3);
    if (!roster.length || !canFight(roster, xp, health))
        throw new Error('В команде нет боеспособных зверей');
    const team = roster.map(id => { const beast = withGear(scaledBeast(id, xp), equipment[id], upgrades); return { id, beast: { ...beast, attack: beast.attack + bonus.attack, defense: beast.defense + bonus.defense, gear: equipment[id] ? baseLoadout(equipment[id]!) : undefined }, hp: currentHp(id, xp, health), energy: START_ENERGY, cooldown: 0 }; });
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
    const enemy = { ...battle.enemy, trial: trial.id, name: trial.name, hp: trial.hp, attack: trial.attack, defense: trial.defense, level: trial.level, speed: TRIAL_SPEEDS[trial.id] };
    return { ...battle, enemy, enemyHp: trial.hp, log: [`${trial.name}. Испытание началось.`] };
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
    thornwarden: 80, 'echo-prism-warden': 85, 'echo-canal-warden': 110,
    'echo-belfry-warden': 125, 'echo-strata-warden': 65, 'echo-cordis': 85,
    'echo-garden-warden': 90, 'echo-mirror-warden': 115, 'echo-resonator-warden': 70,
    'echo-silent-warden': 130, 'echo-noctyl': 120,
};
export const PLAYABLE_ACTIONS: readonly PlayableAction[] = ['attack', 'skill', 'heavy', 'ward', 'weapon'];
export const actionCost = (beast: Beast, action: PlayableAction) => action === 'skill' ? SKILL_COST : isExtra(action) ? skillRule(beast, action).cost : 0;
export function actionPriority(beast: Beast, action: Action | 'switch'): number {
    if (action === 'switch')
        return 2;
    if (action === 'heavy')
        return -1;
    if (action === 'weapon')
        return weaponTactic(beast.gear)?.priority ?? 0;
    if (isInnate(action)) {
        const move = beastMoves(beast)[action];
        if (move.shield || move.guard || actionCost(beast, action) === 1)
            return 1;
    }
    return 0;
}
// Snapshot modifiers are evaluated before either action; initiative never changes mid-round.
export function effectiveSpeed(beast: Beast, modifier = 0): number {
    return Math.max(1, Math.round(beast.speed * (1 + modifier)));
}
export function statusSpeed(beast: Beast, s?: CombatState): number { return effectiveSpeed(beast, (s?.haste ? .20 : 0) - (s?.slow ? .25 : 0) - (s?.chill ? .15 : 0)); }
export function initiativeOrder(b: Battle, allyAction: PlayableAction | 'switch', enemyAction: PlayableAction) {
    const priority = actionPriority(b.ally, allyAction) - actionPriority(b.enemy, enemyAction);
    const speed = statusSpeed(b.ally, b.tactics?.allies[b.activeId]) - statusSpeed(b.enemy, b.tactics?.enemy);
    const tied = priority === 0 && speed === 0;
    const first = (priority || speed) > 0 ? 'ally' : (priority || speed) < 0 ? 'enemy' : b.initiativeTie ?? 'enemy';
    const second = first === 'ally' ? 'enemy' : 'ally';
    return { first, second, tied, nextTie: tied ? second : b.initiativeTie } as const;
}
export function enemyIntent(turn: number) { return turn % 3 === 0 ? 'skill' : 'attack'; }
function tick(team: FighterState[]): FighterState[] {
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
function replace(team: FighterState[], f: FighterState): FighterState[] { return team.map(x => x.id === f.id ? f : x); }
export function freshTactics(b: Battle): Tactics { return { allies: Object.fromEntries(b.team.map(f => [f.id, emptyCombat()])), enemy: emptyCombat(), enemyEnergy: START_ENERGY, enemyCd: {} }; }
function copyTactics(b: Battle): Tactics { const t = b.tactics ?? freshTactics(b); return { allies: Object.fromEntries(b.team.map(f => [f.id, { ...(t.allies[f.id] ?? emptyCombat()) }])), enemy: { ...t.enemy }, enemyEnergy: t.enemyEnergy, enemyCd: { ...t.enemyCd } }; }
// Future resurrection hook: only an explicit, paid resolver action may call this.
// Not connected to any current move, UI command, consumable or enemy AI.
export function reviveDuoAlly(b: Battle, casterId: BeastId, targetId: BeastId, fraction: number): Battle {
    if (!b.duo || b.status !== 'active' || b.enemyHp <= 0 || casterId === targetId || !Number.isFinite(fraction) || fraction <= 0 || fraction > 1 || !b.team.some(f => f.id === casterId && f.hp > 0))
        return b;
    const target = b.team.find(f => f.id === targetId && f.hp === 0);
    if (!target)
        return b;
    const t = copyTactics(b), prior = t.allies[targetId] ?? emptyCombat();
    // Do not reset one-use passive or protection lockouts; no free energy/CD.
    t.allies[targetId] = { ...emptyCombat(), used: prior.used, freezeLock: prior.freezeLock, ...(prior.shieldLock ? { shieldLock: prior.shieldLock } : {}) };
    const hp = Math.max(1, Math.min(target.beast.hp, Math.round(target.beast.hp * fraction)));
    const team = replace(b.team, { ...target, hp, energy: 0 });
    const deployed = b.deployed.includes(targetId) ? b.deployed : [...b.deployed, targetId];
    return sync({ ...b, tactics: t, deployed, log: [...b.log, `${target.beast.name}: воскрешение, ${hp} HP.`].slice(-100) }, team);
}
// Select once from the public pre-round state. No reading the player's chosen action.
// First two encounters deliberately teach basics; later foes evaluate their own kit.
export function plannedEnemyAction(b: Battle): PlayableAction {
    const t = b.tactics ?? freshTactics(b), energy = t.enemyEnergy, cd = t.enemyCd, id = b.enemy.id as BeastId;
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
        let n = damage(b.enemy, { ...b.ally, defense: b.ally.defense * (1 - armor) }, power, elemental, false) * reactionMultiplier * (own.weak ? .8 : 1) * (target.vulnerable ? 1.2 : 1) * (own.rage ? 1 + own.rage / 100 : 1) * (id === 'iron' && own.used && !b.enemy.trial ? 1.2 : 1);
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
        if (!b.enemy.trial && !own.used && k === 'ward') {
            if (id === 'veilram' && hp < .50)
                value += b.enemy.hp * .04;
            if (id === 'glintnewt' && (own.weak || own.vulnerable))
                value += b.enemy.attack * .55;
            if (id === 'faultmole' && hp < .58 && !own.counter)
                value += b.ally.attack * .45;
        }
        if (!b.enemy.trial && id === 'chimeowl' && !own.used && hit > 0 && energy === cost)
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
            if (role === 'assassin' && hit > 0 && (urgent || actionPriority(b.enemy, k) > 0 && statusSpeed(b.enemy, own) <= statusSpeed(b.ally, target)))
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
export function situationalPower(move: Move, state: CombatState, hp: number, maxHp: number, suppressExploit = false): number {
    return move.power * (!suppressExploit && move.exploit && state[move.exploit] ? 1 + (move.bonus ?? 0) : 1) * (move.execute && hp <= maxHp * .30 ? 1 + move.execute : 1);
}
export function actionName(id: BeastId, a: Action, beast?: Beast): string { return a === 'attack' ? 'Обычная атака' : a === 'guard' ? 'Защита' : a === 'weapon' ? 'Навык оружия' : (beast ? beastMoves(beast) : MOVES[id])[a].name; }
type Unit = {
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
};
export type VisualPhase = {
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
const phaseValues = (a: Unit, e: Unit) => [a.hp, e.hp, a.s.shield, e.s.shield] as const;
function reportPhase(observer: VisualObserver | undefined, side: VisualPhase['side'], action: VisualPhase['action'], a: Unit, e: Unit, old: ReturnType<typeof phaseValues>, lines: string[], turnEffects: readonly TurnEffect[], skillEvents: SkillVisualEvents) {
    if (!observer)
        return;
    const actor = side === 'ally' ? a : e;
    const id = idOf(actor);
    const move = isInnate(action as Action) ? beastMoves(actor.beast)[action as Innate] : undefined;
    observer({ side, action, log: lines, skillEvents: { ...skillEvents }, turnEffects: [...turnEffects], element: actor.beast.element, title: action === 'skip' ? 'Пропуск действия' : action === 'switch' ? 'Смена зверя' : action === 'weapon' ? extraName(id, 'weapon', actor.beast.gear) : actionName(id, action, actor.beast), attack: action === 'attack' || action === 'weapon' || !!(move && move.power > 0), allyDelta: a.hp - old[0], enemyDelta: e.hp - old[1], allyShieldDelta: a.s.shield - old[2], enemyShieldDelta: e.s.shield - old[3], passives: lines.filter(line => line.startsWith('✦ ')).map(line => line.slice(2)), allyHp: a.hp, enemyHp: e.hp, allyEnergy: a.energy, enemyEnergy: e.energy, allyCombat: { ...a.s }, enemyCombat: { ...e.s } });
}
const idOf = (u: Unit) => u.beast.id as BeastId;
const pct = (u: Unit, n: number) => Math.max(1, Math.round(u.beast.hp * n));
function heal(u: Unit, n: number, lines: string[]) {
    if (u.hp <= 0)
        return;
    const amount = Math.min(u.beast.hp - u.hp, Math.max(0, Math.round(n)));
    if (amount) {
        u.hp += amount;
        lines.push(`${u.beast.name}: +${amount} HP.`);
    }
}
function shield(u: Unit, n: number, lines: string[]) {
    if (u.hp <= 0 || !canCreateShield(u.s))
        return;
    u.s.shield = pct(u, shieldFraction(n));
    u.s.shieldRounds = SHIELD_ROUNDS;
    u.s.shieldLock = SHIELD_LOCK + 1;
    lines.push(`${u.beast.name}: щит ${u.s.shield} (2 раунда).`);
}
function tickShield(s: CombatState, name: string, lines: string[]) {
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
function passive(u: Unit, lines: string[]) { lines.push(`✦ ${u.beast.name}: ${beastPassive(u.beast).name}!`); }
const labels: Record<Effect, string> = { burn: 'Горение', bleed: 'Кровотечение', regen: 'Регенерация', weak: 'Ослабление', vulnerable: 'Уязвимость', freeze: 'Заморозка' };
function grantBonusEnergy(u: Unit) {
    if (u.bonusEnergy)
        return;
    const gain = Math.min(1, MAX_ENERGY - u.energy);
    u.energy += gain;
    u.bonusEnergy = gain;
}
function drainEnergy(unit: Unit, amount: number, lines: string[], events?: SkillVisualEvents) {
    const before = unit.energy;
    unit.energy = Math.max(unit.reserved, unit.energy - amount);
    const drained = before - unit.energy;
    if (!drained)
        return;
    if (events)
        events.drained += drained;
    lines.push(`${unit.beast.name}: −${drained} энергия.`);
}
function applyEffect(u: Unit, e: Effect, duration: number, lines: string[], tickAfterHit = false) {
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
function hurt(u: Unit, n: number, lines: string[]): number {
    const old = u.hp;
    if (!old || n <= 0)
        return 0;
    u.hp = Math.max(0, old - Math.round(n));
    if (!u.hp && idOf(u) === 'basalt' && !u.s.used) {
        u.hp = 1;
        u.s.used = true;
        passive(u, lines);
    }
    return old - u.hp;
}
function bonusHit(a: Unit, d: Unit, n: number, lines: string[]) {
    if (!a.hp || !d.hp)
        return;
    const absorb = Math.min(d.s.shield, n);
    d.s.shield -= absorb;
    const lost = hurt(d, n - absorb, lines);
    lines.push(`${a.beast.name}: дополнительный удар ${lost} HP${absorb ? ` (щит −${absorb})` : ''}.`);
}
function charge(a: Unit, d: Unit, lines: string[]) {
    if (++a.s.charge >= 3) {
        a.s.charge = 0;
        passive(a, lines);
        bonusHit(a, d, Math.round(a.beast.attack * .6), lines);
    }
}
function direct(a: Unit, d: Unit, n: number, pierce: number, lines: string[], events?: SkillVisualEvents): number {
    if (n <= 0 || !d.hp)
        return 0;
    if (a.s.weak)
        n = Math.max(1, Math.round(n * .8));
    if (d.s.vulnerable)
        n = Math.round(n * 1.2);
    if (idOf(a) === 'ember' && !a.s.used && a.hp <= a.beast.hp * .3) {
        a.s.used = true;
        n = Math.round(n * 1.4);
        passive(a, lines);
    }
    const potentialAbsorb = Math.min(d.s.shield, n);
    const absorb = Math.min(d.s.shield, Math.max(0, n - Math.round(n * pierce)));
    d.s.shield -= absorb;
    const lost = hurt(d, n - absorb, lines);
    if (events)
        events.pierced += Math.min(potentialAbsorb - absorb, lost);
    lines.push(`${a.beast.name}: ${lost} урона HP${absorb ? ` · щит −${absorb}` : ''}.`);
    if (d.hp && lost && !d.beast.trial && idOf(d) === 'veilram' && !d.s.used && d.hp <= d.beast.hp * .5) {
        d.s.used = true;
        passive(d, lines);
        heal(d, pct(d, .08), lines);
    }
    if (d.hp && lost && d.s.counter && !d.beast.trial && idOf(d) === 'faultmole' && !d.s.used) {
        d.s.used = true;
        passive(d, lines);
        applyEffect(a, 'weak', 1, lines, true);
    }
    if (d.hp && lost && idOf(d) === 'aether' && !d.s.used && d.hp <= d.beast.hp * .5) {
        d.s.used = true;
        d.s.burn = 0;
        d.s.bleed = 0;
        d.s.weak = 0;
        d.s.vulnerable = 0;
        clearMarks(d.s);
        passive(d, lines);
        if (d.beast.trial)
            shield(d, .25, lines);
        else
            setRage(d, .20, lines);
    }
    if (d.hp && idOf(d) === 'iron' && lost && !d.s.used && d.hp <= d.beast.hp * .35) {
        d.s.used = true;
        passive(d, lines);
    }
    if (d.hp && !d.beast.trial && idOf(d) === 'quartz' && !d.s.ready && (lost || absorb)) {
        if (++d.s.count >= 3) {
            d.s.count = 0;
            d.s.ready = true;
            lines.push(`${d.beast.name}: резонанс готов.`);
        }
    }
    if (idOf(a) === 'harpy' && lost && d.s.bleed) {
        passive(a, lines);
        bonusHit(a, d, Math.round(a.beast.attack * .25), lines);
    }
    if (idOf(a) === 'thorn' && !a.beast.trial && d.s.weak && lost) {
        passive(a, lines);
        heal(a, lost * .25, lines);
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
                drainEnergy(a, 1, lines);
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
    if (d.hp && idOf(d) === 'scarab' && lost && d.energy === 0 && !d.s.used) {
        d.s.used = true;
        grantBonusEnergy(d);
        passive(d, lines);
    }
    if (d.hp && idOf(d) === 'tide' && absorb && !d.s.shield && !d.s.used) {
        d.s.used = true;
        passive(d, lines);
        applyEffect(d, 'regen', 2, lines);
    }
    if (idOf(a) === 'moon' && a.hp <= a.beast.hp * .5 && lost) {
        passive(a, lines);
        heal(a, lost * .2, lines);
    }
    if (d.hp && idOf(d) === 'stone' && !d.s.used && d.hp <= d.beast.hp * .5) {
        d.s.used = true;
        passive(d, lines);
        setRage(d, .30, lines);
    }
    if (d.hp && absorb && idOf(d) === 'sentinel') {
        passive(d, lines);
        bonusHit(d, a, Math.max(1, Math.round(absorb * .3)), lines);
    }
    if (a.hp && absorb && idOf(a) === 'spark')
        charge(a, d, lines);
    if (d.hp && d.s.ready && idOf(d) === 'fern') {
        d.s.ready = false;
        passive(d, lines);
        applyEffect(a, 'weak', 2, lines);
    }
    if (d.hp && d.s.ready && idOf(d) === 'obsidian') {
        d.s.ready = false;
        passive(d, lines);
        bonusHit(d, a, Math.round(d.beast.attack * .35), lines);
    }
    if (d.hp && idOf(d) === 'cinder') {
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
function setRage(u: Unit, power: number, lines: string[]) {
    u.s.rage = Math.max(u.s.rage ?? 0, Math.round(power * 100));
    u.s.rageRounds = 3;
    lines.push(`${u.beast.name}: ярость +${u.s.rage}%.`);
}
function tickReserveStatuses(s: CombatState) {
    for (const key of ['burn', 'bleed', 'regen', 'weak', 'vulnerable'] as const)
        if (s[key])
            s[key]--;
    if (s.freezeLock && !s.freeze)
        s.freezeLock--;
}
function tickNewStatuses(s: CombatState) {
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
function periodic(u: Unit, lines: string[], turnEffects?: TurnEffect[]) {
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
function begin(u: Unit, lines: string[], turnEffects?: TurnEffect[], legacy = true): boolean {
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
function finish(u: Unit) {
    if (u.s.weak)
        u.s.weak--;
    if (u.s.vulnerable)
        u.s.vulnerable--;
}
function execute(a: Unit, d: Unit, action: PlayableAction, lines: string[], enemy = false, events?: SkillVisualEvents, attackEnergy = 1) {
    const id = idOf(a), move = isInnate(action) ? beastMoves(a.beast)[action] : undefined;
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
        const reaction = selectReaction(move?.reaction ?? (weapon && a.beast.gear?.weapon === 'hammer' ? 'shatter' : weapon && a.beast.gear?.weapon === 'fang' ? 'rend' : undefined), d.s);
        const power = talentPower(a.beast, action) * (move ? situationalPower(move, d.s, d.hp, d.beast.hp, !!reaction) * (enemy && action === 'skill' ? 1.35 / 1.65 : 1) * (id === 'spark' && action === 'heavy' ? 1 + .15 * a.s.charge : 1) : action === 'weapon' ? skillRule(a.beast, 'weapon').power : 1);
        lines.push(`${action === 'weapon' ? extraName(id, 'weapon', a.beast.gear) : actionName(id, action, a.beast)}${enemy && action === 'skill' ? ' (стихийный удар)' : ''}.`);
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
            if (!a.beast.trial && id === 'iron' && a.s.used)
                multiplier *= 1.20;
            if (!a.beast.trial && id === 'quartz' && a.s.ready && move) {
                multiplier *= 1.25;
                a.s.ready = false;
                a.s.count = 0;
                passive(a, lines);
            }
            direct(a, d, Math.round(damage(a.beast, reaction?.armor ? { ...d.beast, defense: d.beast.defense * (1 - reaction.armor) } : d.beast, power, !!move, d.guard) * multiplier), move?.pierce ?? weapon?.pierce ?? 0, lines, events);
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
                if (reaction.mark === 'darkMark' && a.hp && !a.beast.trial && id === 'eclipse') {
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
            if (!a.beast.trial && id === 'glintnewt' && action === 'ward' && !a.s.used && (a.s.weak || a.s.vulnerable)) {
                a.s.used = true;
                grantBonusEnergy(a);
                passive(a, lines);
            }
            if (!a.beast.trial && id === 'chimeowl' && power > 0 && d.hp < beforeHitHp && !a.energy && !a.s.used) {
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
function resolveRound(b: Battle, team: FighterState[], id: BeastId, action: PlayableAction | 'switch', t: Tactics, lines: string[], observer?: VisualObserver): Battle {
    let f = team.find(x => x.id === id)!;
    // Decisions and ordering are locked from the same public pre-round snapshot.
    const intent = plannedEnemyAction(b);
    const order = initiativeOrder(b, action, intent);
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
        const n = power > 0 ? damage(b.enemy, { ...f.beast, defense: f.beast.defense * (1 - (reaction?.armor ?? 0)) }, power, !!move) * (reaction?.multiplier ?? 1) * (own.weak ? .8 : 1) * (target.vulnerable ? 1.2 : 1) : 0;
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
    priority: number;
    speed: number;
    index: number;
};
export function duoInitiative(b: Battle, plan: DuoPlan, intent = duoEnemyPlan(b)) {
    const living = b.team.filter(f => f.hp > 0);
    const entries: DuoInitiativeEntry[] = living.flatMap((f, index) => {
        const action = plan[f.id];
        return action && legalDuoAction(b, f.id, action) ? [{ id: f.id, beast: f.beast, action, priority: actionPriority(f.beast, action), speed: statusSpeed(f.beast, b.tactics?.allies[f.id]), index }] : [];
    });
    const boss = bossState(b);
    const enemy: DuoInitiativeEntry = { id: null, beast: b.enemy, action: intent.action, priority: boss?.ready ? -2 : actionPriority(b.enemy, intent.action), speed: statusSpeed(b.enemy, b.tactics?.enemy), index: living.length };
    entries.push(enemy);
    const preferred = b.initiativeTie ?? 'enemy';
    const tied = entries.some(entry => entry.id !== null && entry.priority === enemy.priority && entry.speed === enemy.speed);
    const complete = living.length > 0 && entries.length === living.length + 1 && Object.keys(plan).every(id => living.some(f => f.id === id));
    if (complete)
        entries.sort((a, c) => c.priority - a.priority || c.speed - a.speed || ((a.id === null) !== (c.id === null) ? ((a.id === null) === (preferred === 'enemy') ? -1 : 1) : a.index - c.index));
    return { entries, preferred, tied, complete, intent };
}
// Two former switching passives need a live trigger when reserves no longer exist.
function duoSupportPassive(actor: Unit, partner: Unit | undefined, lines: string[]) {
    if (!actor.hp || actor.beast.trial || actor.s.used)
        return;
    const recipient = partner?.hp ? partner : actor;
    if (idOf(actor) === 'gale' && recipient.energy < MAX_ENERGY && !recipient.bonusEnergy) {
        grantBonusEnergy(recipient);
        actor.s.used = true;
        passive(actor, lines);
        lines.push(`${recipient.beast.name}: +1 энергия от Попутного ветра.`);
    }
    else if (idOf(actor) === 'glacier' && (recipient.s.haste ?? 0) < 3) {
        recipient.s.haste = 3;
        actor.s.used = true;
        passive(actor, lines);
        lines.push(`${recipient.beast.name}: ускорение от Северного крыла.`);
    }
}
export function resolveDuoRound(b: Battle, plan: DuoPlan, observer?: VisualObserver): Battle {
    const living = b.team.filter(f => f.hp > 0);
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
    for (const entry of order) {
        if (!e.hp || ![...allies.values()].some(u => u.hp > 0))
            break;
        if (!entry.unit.hp)
            continue;
        const id = entry.id ?? (boss?.ready ? living.find(f => allies.get(f.id)?.hp)?.id : allies.get(intent.target)?.hp ? intent.target : living.find(f => allies.get(f.id)?.hp)?.id);
        if (!id)
            break;
        const a = allies.get(id)!, side = entry.id === null ? 'enemy' : 'ally';
        const actor = entry.unit, target = side === 'ally' ? e : a;
        const old = phaseValues(a, e), start = first ? 0 : lines.length;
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
                    reportPhase(phase => observer({ ...phase, title: `${rule.title}: сорвано`, allyId: id, allies: Object.fromEntries([...allies].map(([key, u]) => [key, { hp: u.hp, energy: u.energy, combat: { ...u.s } }])) }), side, 'skip', a, e, old, lines.slice(start), turnEffects, events);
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
                        if (kind === 'cordis')
                            drainEnergy(victim, 1, lines, event);
                        if (kind === 'noctyl')
                            applyEffect(victim, 'vulnerable', 1, lines);
                    }
                    if (observer)
                        reportPhase(phase => observer({ ...phase, title: rule.title, allyId: key, allies: Object.fromEntries([...allies].map(([key, u]) => [key, { hp: u.hp, energy: u.energy, combat: { ...u.s } }])) }), side, 'heavy', victim, e, prior, lines.slice(lineStart), firstHit ? turnEffects : [], event);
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
            reportPhase(phase => observer({ ...phase, allyId: id, allies: Object.fromEntries([...allies].map(([key, u]) => [key, { hp: u.hp, energy: u.energy, combat: { ...u.s } }])) }), side, allowed ? entry.action : 'skip', a, e, old, lines.slice(start), turnEffects, events);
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
    return sync({ ...battleWithoutBoss, ...(nextBoss ? { boss: nextBoss } : {}), ...(tied ? { initiativeTie: preferred === 'enemy' ? 'ally' : 'enemy' } : {}), tactics: t, enemyHp: e.hp, turn: status === 'victory' ? b.turn : b.turn + 1, status, lastAction: plan[b.activeId] ?? 'attack', log: [...b.log, ...lines].slice(-100) }, team, survivor?.id ?? b.activeId);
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
export const XP_REWARDS: Record<EnemyId, number> = { ...VALLEY_XP, moss: 40, ember: 60, wisp: 70, sentinel: 90, spark: 50, stone: 60, gale: 60, fern: 100, moon: 120, obsidian: 140, storm: 160, frost: 180, glacier: 200, cinder: 220, basalt: 240, thorn: 260, ray: 280, tide: 300, phoenix: 320, quartz: 340, harpy: 360, scarab: 380, leviathan: 400, eclipse: 420, iron: 440, aether: 800 };
export type Progress = {
    xp: number;
    cards: string[];
    defeated: string[];
    beastXp: Partial<Record<BeastId, number>>;
    beastTalents?: BeastTalents;
    beastSkillMastery?: BeastSkillMastery;
};
export function beastExperience(id: BeastId, xp: number | Progress): number { return typeof xp === 'number' ? xp : xp.beastXp?.[id] ?? 0; }
export const initialProgress: Progress = { xp: 0, cards: ['aqua'], defeated: [], beastXp: { aqua: 0 } };
export function captureResult(progress: Progress, b: Battle, roll = b.captureRoll ?? 1): 'owned' | 'captured' | 'missed' {
    if (b.enemy.trial)
        return 'missed';
    if (progress.cards.includes(b.enemy.id))
        return 'owned';
    return b.status === 'victory' && roll >= 0 && roll < captureChance(b.enemy.rarity) ? 'captured' : 'missed';
}
export function claimVictory(progress: Progress, b: Battle, roll = b.captureRoll ?? Math.random()): Progress {
    if (b.status !== 'victory' || b.enemy.trial)
        return progress;
    const first = !progress.defeated.includes(b.enemy.id), captured = captureResult(progress, b, roll) === 'captured';
    if (!first && !captured)
        return progress;
    const reward = first ? XP_REWARDS[b.enemy.id as EnemyId] : 0;
    const beastXp = { ...progress.beastXp };
    if (first) {
        const deployed = b.deployed.filter(id => progress.cards.includes(id));
        deployed.forEach((id, i) => { beastXp[id] = beastExperience(id, progress) + Math.floor(reward / deployed.length) + (i < reward % deployed.length ? 1 : 0); });
    }
    const id = b.enemy.id as BeastId;
    if (captured)
        beastXp[id] = (BEASTS[id].level - 1) * 40;
    return { ...progress, beastXp, xp: progress.xp + reward, cards: captured ? [...progress.cards, id] : progress.cards, defeated: first ? [...progress.defeated, id] : progress.defeated };
}
