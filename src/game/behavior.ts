import { patrolStep, type Patrol } from './hunting.ts';
import { floorNumber, isFrontier, freePoint, movePlayer, type Encounter, type Point, type Zone } from './world.ts';
export type Temperament = 'calm' | 'shy' | 'aggressive';
const SHY = new Set(['gale', 'spark', 'moon', 'frost', 'glacier', 'ray', 'harpy', 'glintnewt', 'chimeowl', 'reedserpent', 'ashowl', 'auroraowl', 'mistowl']);
const AGGRESSIVE = new Set(['ember', 'stone', 'sentinel', 'obsidian', 'storm', 'cinder', 'basalt', 'thorn', 'phoenix', 'quartz', 'scarab', 'leviathan', 'eclipse', 'iron', 'aether', 'faultmole', 'amberlynx', 'sunjackal', 'mossstag', 'stormlynx', 'frostgolem', 'runelynx', 'stargolem']);
export const temperament = (id: Encounter['id']): Temperament => SHY.has(id) ? 'shy' : AGGRESSIVE.has(id) ? 'aggressive' : 'calm';
export const temperamentName = (id: Encounter['id']) => ({ calm: 'Мирный', shy: 'Пугливый', aggressive: 'Агрессивный' }[temperament(id)]);
const dist = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.z - b.z);
// React locally; no forced battle. Stay within the same territory as the existing patrol.
export function behaviorStep(state: Patrol, home: Encounter, zone: Zone, hero: Point, dt: number, rng: () => number = Math.random): Patrol {
    const kind = temperament(home.id), p = state.point, d = dist(p, hero), radius = floorNumber(zone) === 10 ? 2.4 : zone === 'clearing' || zone === 'forest' || isFrontier(zone) ? 4.5 : 3;
    if (kind === 'calm' || dist(home, hero) > radius + 2 || d > 4.5 || (kind === 'aggressive' && d < 1.6)) {
        if (kind === 'aggressive' && d < 1.6 && dist(home, hero) <= radius + 2)
            return { point: p, goal: null, wait: .2 };
        return patrolStep(state, home, zone, dt, rng);
    }
    const direction = kind === 'shy' ? -1 : 1, angle = d > .001 ? Math.atan2(hero.z - p.z, hero.x - p.x) : rng() * Math.PI * 2;
    for (const a of [0, .5, -.5, 1, -1, 1.5, -1.5]) {
        const next = movePlayer(p, Math.cos(angle + a) * direction, Math.sin(angle + a) * direction, Math.max(0, Math.min(.05, dt)), kind === 'shy' ? 2.2 : 1.9, zone);
        if (dist(next, home) <= radius + .0001 && freePoint(next, zone) && dist(next, p) > .00001 && (kind === 'shy' ? dist(next, hero) > d : dist(next, hero) < d))
            return { point: next, goal: next, wait: 0 };
    }
    return { point: p, goal: null, wait: .2 };
}
