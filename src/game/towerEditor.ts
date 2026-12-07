import { rebuildTowerLayout, towerWalkable, type TowerLayout, type TowerRoom } from './towerLayout.ts';
import type { Point } from './world.ts';
export const TOWER_EDITOR_LIMIT = 24;
export const TOWER_ROOM_LIMIT = 24;
export const towerEditorKey = (zone: string) => `card-game-v2.tower-layout.v1.${zone}`;
export const encodeTowerRooms = (zone: string, rooms: readonly TowerRoom[]) => JSON.stringify({ version: 1, zone, rooms }, null, 2);
export function decodeTowerRooms(zone: string, raw: string): TowerRoom[] {
    if (raw.length > 50000)
        throw Error('Файл слишком большой.');
    const data = JSON.parse(raw);
    if (!data || data.version !== 1 || data.zone !== zone || !Array.isArray(data.rooms) || data.rooms.length < 1 || data.rooms.length > TOWER_ROOM_LIMIT)
        throw Error('Неверная версия, этаж или количество комнат.');
    return data.rooms.map((r: TowerRoom) => {
        if (!r || !['entry', 'hall', 'passage', 'alcove', 'boss'].includes(r.role) || ![r.left, r.right, r.north, r.south].every(n => Number.isFinite(n) && Math.abs(n) <= TOWER_EDITOR_LIMIT && Math.abs(n * 10 - Math.round(n * 10)) < 1e-6))
            throw Error('Некорректные границы комнаты.');
        const min = r.role === 'boss' ? 9 : r.role === 'passage' ? 2 : 4;
        if (r.right - r.left < min - 1e-8 || r.south - r.north < min - 1e-8)
            throw Error('Комната или коридор слишком узкие.');
        const bounds = { left: r.left, right: r.right, north: r.north, south: r.south };
        if (r.role === 'passage') {
            if (r.axis !== 'x' && r.axis !== 'z')
                throw Error('Некорректное направление коридора.');
            return { ...bounds, role: r.role, axis: r.axis };
        }
        return { ...bounds, role: r.role };
    });
}
export type TowerAnchor = Point & {
    label: string;
    range?: number;
};
type Obstacle = Point & {
    radius: number;
};
const free = (layout: TowerLayout, obstacles: readonly Obstacle[], p: Point) => towerWalkable(layout, p) && !obstacles.some(o => Math.hypot(o.x - p.x, o.z - p.z) < o.radius + .42);
const step = .25, side = TOWER_EDITOR_LIMIT * 2 / step + 1;
const gridPoint = (i: number): Point => ({ x: (i % side) * step - TOWER_EDITOR_LIMIT, z: Math.floor(i / side) * step - TOWER_EDITOR_LIMIT });
const gridIndex = (p: Point) => {
    const x = Math.round((p.x + TOWER_EDITOR_LIMIT) / step), z = Math.round((p.z + TOWER_EDITOR_LIMIT) / step);
    return x < 0 || z < 0 || x >= side || z >= side ? -1 : z * side + x;
};
function flood(layout: TowerLayout, obstacles: readonly Obstacle[], entry: Point) {
    const walk = new Uint8Array(side * side), seen = new Uint8Array(side * side), q = new Int32Array(side * side);
    for (let i = 0; i < walk.length; i++)
        if (free(layout, obstacles, gridPoint(i)))
            walk[i] = 1;
    let head = 0, tail = 0;
    const start = gridIndex(entry);
    if (walk[start]) {
        seen[start] = 1;
        q[tail++] = start;
    }
    while (head < tail) {
        const i = q[head++], p = gridPoint(i);
        for (const j of [i - 1, i + 1, i - side, i + side]) {
            if (j < 0 || j >= walk.length || seen[j] || !walk[j] || Math.abs(j - i) === 1 && Math.floor(j / side) !== Math.floor(i / side))
                continue;
            const n = gridPoint(j);
            if (!free(layout, obstacles, { x: (p.x + n.x) / 2, z: (p.z + n.z) / 2 }))
                continue;
            seen[j] = 1;
            q[tail++] = j;
        }
    }
    return { walk, seen };
}
export function validateTowerRooms(zone: string, base: TowerLayout, rooms: readonly TowerRoom[], obstacles: readonly Obstacle[], anchors: readonly TowerAnchor[], entry: Point, player?: Point): string | null {
    let clean: TowerRoom[];
    try {
        clean = decodeTowerRooms(zone, encodeTowerRooms(zone, rooms));
    }
    catch (e) {
        return e instanceof Error ? e.message : 'Некорректная карта.';
    }
    if (clean.filter(r => r.role === 'entry').length !== 1 || clean.filter(r => r.role === 'boss').length !== base.rooms.filter(r => r.role === 'boss').length)
        return 'Сохрани входной зал и исходное количество арен боссов.';
    // Fixed sanctum portal, columns and sigil depend on the original boss hall.
    if (base.theme === 'sanctum') {
        const old = base.rooms.find(r => r.role === 'boss')!, next = clean.find(r => r.role === 'boss')!;
        if (next.left > old.left || next.right < old.right || next.north > old.north || next.south < old.south)
            return 'Сердце башни можно расширять, но нельзя обрезать исходную арену.';
    }
    const next = rebuildTowerLayout(base, clean);
    if (obstacles.some(o => towerWalkable(base, o, .45) && !towerWalkable(next, o, .45)))
        return 'Новая граница пересекает исходную колонну.';
    if (base.theme === 'eclipse' && !towerWalkable(next, { x: 0, z: -8.8 }, 2.6))
        return 'Сохрани пространство вокруг печати затмения.';
    if (player && !free(next, obstacles, player))
        return 'Новая стена перекрывает героя.';
    if (!free(next, obstacles, entry))
        return 'Перекрыта точка входа.';
    const before = flood(base, obstacles, entry), after = flood(next, obstacles, entry);
    for (const a of anchors) {
        if (free(base, obstacles, a) && !free(next, obstacles, a))
            return `Перекрыта точка: ${a.label}.`;
        const range = a.range ?? 2;
        for (let dx = -range; dx <= range; dx += .25)
            for (let dz = -range; dz <= range; dz += .25) {
                if (Math.hypot(dx, dz) > range)
                    continue;
                const i = gridIndex({ x: a.x + dx, z: a.z + dz });
                if (before.seen[i] && !after.seen[i])
                    return `Перекрыт подход: ${a.label}.`;
            }
    }
    if (player) {
        let connected = false;
        for (let dx = -.5; dx <= .5; dx += step)
            for (let dz = -.5; dz <= .5; dz += step) {
                const i = gridIndex({ x: player.x + dx, z: player.z + dz });
                if (!after.seen[i])
                    continue;
                const p = gridPoint(i);
                if ([.25, .5, .75, 1].every(t => free(next, obstacles, { x: player.x + (p.x - player.x) * t, z: player.z + (p.z - player.z) * t })))
                    connected = true;
            }
        if (!connected)
            return 'Герой отрезан от входа.';
    }
    for (let i = 0; i < after.walk.length; i++)
        if (after.walk[i] && !after.seen[i] && (!before.walk[i] || before.seen[i]))
            return 'Есть изолированная комната или слишком узкий проход.';
    for (const r of clean) {
        let reachable = false;
        for (let z = Math.ceil(r.north / step) * step; z <= r.south && !reachable; z += step)
            for (let x = Math.ceil(r.left / step) * step; x <= r.right; x += step)
                if (after.seen[gridIndex({ x, z })]) {
                    reachable = true;
                    break;
                }
        if (!reachable)
            return 'Одна из комнат недоступна от входа.';
    }
    return null;
}
