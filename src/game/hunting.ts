import type { Battle, EnemyId } from './battle.ts';
import { NOCTYL_TRIAL_ID, isEchoTower, type EchoZone } from './echoTower.ts';
import { encountersFor, isFrontier, floorNumber, freePoint, movePlayer, INTERACT_RANGE, type Encounter, type Point, type Zone, type FrontierZone } from './world.ts';
// One independent card roll per completed encounter. Rates are deliberately separate from XP/gold.
export const HUNT_RULES: Readonly<Record<string, {
    chance: number;
    seconds: number;
}>> = {
    'Обычный': { chance: .70, seconds: 30 }, 'Необычный': { chance: .50, seconds: 45 },
    'Редкий': { chance: .30, seconds: 60 }, 'Эпический': { chance: .18, seconds: 90 },
    'Легендарный': { chance: .10, seconds: 120 }, 'Мифический': { chance: .05, seconds: 180 },
};
export const captureChance = (rarity: string) => HUNT_RULES[rarity]?.chance ?? 0;
export const respawnSeconds = (rarity: string) => HUNT_RULES[rarity]?.seconds ?? 60;
export const STAR_BOSS_ID = 'star-crown' as const;
export const isRoamingTrial = (id: string): id is typeof NOCTYL_TRIAL_ID | typeof STAR_BOSS_ID => id === NOCTYL_TRIAL_ID || id === STAR_BOSS_ID;
export type RespawnKey = typeof STAR_BOSS_ID | typeof NOCTYL_TRIAL_ID | Encounter['id'] | `${EchoZone | FrontierZone}:${Encounter['id']}`;
export type Respawns = Partial<Record<RespawnKey, number>>;
export const respawnKey = (id: Encounter['id'], zone?: Zone): RespawnKey => zone && (isEchoTower(zone) || isFrontier(zone)) ? `${zone}:${id}` : id;
const remainingForKey = (timers: Respawns, key: RespawnKey, now: number) => Math.max(0, Math.ceil(((timers[key] ?? 0) - now) / 1000));
const scheduleKey = (timers: Respawns, key: RespawnKey, rarity: string, now: number): Respawns => ({ ...timers, [key]: Math.floor(now) + respawnSeconds(rarity) * 1000 });
export const starBossRespawnRemaining = (timers: Respawns, now: number) => remainingForKey(timers, STAR_BOSS_ID, now);
export const noctylRespawnRemaining = (timers: Respawns, now: number) => remainingForKey(timers, NOCTYL_TRIAL_ID, now);
export const scheduleNoctylRespawn = (timers: Respawns, now: number): Respawns => scheduleKey(timers, NOCTYL_TRIAL_ID, 'Мифический', now);
export type LiveEncounter = Omit<Encounter, 'x' | 'z' | 'name' | 'level' | 'color'> & Point & {
    name: string;
    level: number;
    color: string;
    trial?: typeof NOCTYL_TRIAL_ID | typeof STAR_BOSS_ID;
};
export const respawnRemaining = (timers: Respawns, id: Encounter['id'], now: number, zone?: Zone) => remainingForKey(timers, respawnKey(id, zone), now);
export const isSpawned = (timers: Respawns, id: Encounter['id'], now: number, zone?: Zone) => (timers[respawnKey(id, zone)] ?? 0) <= now;
export function scheduleRespawn(timers: Respawns, id: Encounter['id'], rarity: string, now: number, zone?: Zone): Respawns {
    return scheduleKey(timers, respawnKey(id, zone), rarity, now);
}
export function nearestLiveEncounter(p: Point, live: readonly LiveEncounter[]): LiveEncounter | null {
    let result: LiveEncounter | null = null, distance = INTERACT_RANGE;
    for (const e of live) {
        const d = Math.hypot(e.x - p.x, e.z - p.z);
        if (d <= distance) {
            distance = d;
            result = e;
        }
    }
    return result;
}
export type Patrol = {
    point: Point;
    goal: Point | null;
    wait: number;
};
export const startPatrol = (home: Point): Patrol => ({ point: { x: home.x, z: home.z }, goal: null, wait: 0 });
// A short walk inside each encounter's home territory. Pick an unobstructed segment,
// then use the same collision-aware movement as the hero; no jumps through scenery.
export function patrolStep(state: Patrol, home: Point, zone: Zone, dt: number, rng: () => number = Math.random): Patrol {
    dt = Math.max(0, Math.min(.05, dt));
    if (!dt)
        return state;
    if (state.wait > 0)
        return { ...state, wait: Math.max(0, state.wait - dt) };
    const radius = floorNumber(zone) === 10 ? 2.4 : zone === 'clearing' || zone === 'forest' || (zone === 'valley' || isFrontier(zone)) ? 4.5 : 3;
    let goal = state.goal;
    const p = state.point;
    if (!goal) {
        for (let i = 0; i < 16; i++) {
            const a = rng() * Math.PI * 2, r = radius * (.35 + .65 * rng());
            const q = { x: home.x + Math.cos(a) * r, z: home.z + Math.sin(a) * r };
            const d = Math.hypot(q.x - p.x, q.z - p.z);
            if (d < .6 || !freePoint(q, zone))
                continue;
            const steps = Math.ceil(d / .15);
            let safe = true;
            for (let j = 1; j <= steps; j++) {
                const t = j / steps;
                if (!freePoint({ x: p.x + (q.x - p.x) * t, z: p.z + (q.z - p.z) * t }, zone)) {
                    safe = false;
                    break;
                }
            }
            if (safe) {
                goal = q;
                break;
            }
        }
        if (!goal)
            return { ...state, wait: .75 };
    }
    const dx = goal.x - p.x, dz = goal.z - p.z, d = Math.hypot(dx, dz), speed = floorNumber(zone) === 10 ? .85 : 1.35;
    if (d < .06)
        return { point: p, goal: null, wait: .65 + rng() * 1.25 };
    const next = movePlayer(p, dx / d, dz / d, Math.min(dt, d / speed), speed, zone);
    if (Math.hypot(next.x - p.x, next.z - p.z) < .00001)
        return { point: p, goal: null, wait: .25 };
    return { point: next, goal, wait: 0 };
}
// Trials keep their own identity; a trial victory must not mark the base species defeated.
export function victoryRespawns(timers: Respawns, battle: Battle, zone: Zone, now: number): Respawns {
    if (battle.status !== 'victory')
        return timers;
    if (battle.enemy.trial === STAR_BOSS_ID)
        return zone === 'star10' ? scheduleKey(timers, STAR_BOSS_ID, 'Мифический', now) : timers;
    if (battle.enemy.trial === NOCTYL_TRIAL_ID)
        return zone === 'echo10' ? scheduleNoctylRespawn(timers, now) : timers;
    if (battle.enemy.trial || !encountersFor(zone).some(e => e.id === battle.enemy.id))
        return timers;
    return scheduleRespawn(timers, battle.enemy.id as EnemyId, battle.enemy.rarity, now, zone);
}
export type PatrolActor = {
    patrol: Patrol;
    alive: boolean;
};
// The scene owns meshes; the domain owns spawn/reset/pause/step semantics.
export function updatePatrolActor(actor: PatrolActor, home: Point, active: boolean, paused: boolean, step: (patrol: Patrol) => Patrol): void {
    if (active && !actor.alive)
        actor.patrol = startPatrol(home);
    actor.alive = active;
    if (active && !paused)
        actor.patrol = step(actor.patrol);
}
