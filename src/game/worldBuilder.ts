import { decodeOrganization, type SceneOrganization } from './proWorld.ts';
import { decodeBuilderObjects, type BuilderObject } from './advancedWorld.ts';
import { APPEARANCE_DEFAULT, decodeAppearance, type Appearance } from './appearanceStudio.ts';
import { validateOutdoor, OUTDOOR_KINDS } from './outdoorEditor.ts';
import { editorObstacle, type EditorPoint } from './harborEditor.ts';
import { obstacleContains } from './collisionShapes.ts';
import { clearSegment } from './localNavigation.ts';
export const BUILDER_KEY = 'card-game-v2.world-builder.v1';
export const BUILDER_MAX_BYTES = 2000000;
export const BUILDER_MAX_MAPS = 12;
export const BUILDER_LIMITS = [12, 16, 20, 25, 30] as const;
export type BuilderPortal = EditorPoint & {
    id: string;
    target: string;
};
export type BuilderMap = {
    id: string;
    name: string;
    limit: number;
    spawn: EditorPoint;
    objects: BuilderObject[];
    portals: BuilderPortal[];
    appearance: Appearance;
    organization?: SceneOrganization;
};
export type BuilderLibrary = {
    version: 1;
    maps: BuilderMap[];
};
export const emptyBuilder = (): BuilderLibrary => ({ version: 1, maps: [] });
const validId = (v: unknown): v is string => typeof v === 'string' && /^map-[1-9][0-9]{0,5}$/.test(v);
function point(value: unknown, limit: number): EditorPoint {
    if (!value || typeof value !== 'object')
        throw Error('Некорректная точка.');
    const p = value as EditorPoint;
    if (![p.x, p.z].every(n => Number.isFinite(n) && Math.abs(n) <= limit - 2 && Number.isInteger(n * 2)))
        throw Error('Точка должна быть внутри карты на сетке 0.5.');
    return { x: p.x, z: p.z };
}
export function newBuilderMap(library: BuilderLibrary, name = 'Новая локация', limit = 20): BuilderMap {
    if (library.maps.length >= BUILDER_MAX_MAPS)
        throw Error('Лимит: 12 локаций.');
    let n = 1;
    while (library.maps.some(m => m.id === `map-${n}`))
        n++;
    return { id: `map-${n}`, name, limit, spawn: { x: 0, z: 0 }, objects: [], portals: [], appearance: { ...APPEARANCE_DEFAULT } };
}
export function builderObstacles(map: BuilderMap) {
    return map.objects.filter(o => o.kind !== 'relief' && o.kind !== 'surface').map(editorObstacle);
}
export function builderFree(map: BuilderMap, p: EditorPoint, obstacles = builderObstacles(map)): boolean {
    return Number.isFinite(p.x) && Number.isFinite(p.z) && Math.abs(p.x) <= map.limit - .42 && Math.abs(p.z) <= map.limit - .42 && !obstacles.some(o => obstacleContains(p, o, .42));
}
// Use the same actor clearance as playtest, including the boundary margin.
export function builderRoutesReachable(map: BuilderMap): boolean {
    const obstacles = builderObstacles(map), free = (p: EditorPoint) => builderFree(map, p, obstacles);
    if (!free(map.spawn) || map.portals.some(g => !free(g)))
        return false;
    if (!map.portals.length || !obstacles.length)
        return true;
    const step = .5, side = map.limit * 4 + 1, index = (p: EditorPoint) => Math.round((p.z + map.limit) / step) * side + Math.round((p.x + map.limit) / step);
    const seen = new Uint8Array(side * side), queue = new Int32Array(side * side);
    let head = 0, tail = 0;
    const origin = index(map.spawn), goals = new Set(map.portals.map(index));
    seen[origin] = 1;
    queue[tail++] = origin;
    while (head < tail && goals.size) {
        const i = queue[head++];
        goals.delete(i);
        const x = i % side, z = Math.floor(i / side), a = { x: x * step - map.limit, z: z * step - map.limit };
        for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
            const nx = x + dx, nz = z + dz, ni = nz * side + nx;
            if (nx < 0 || nz < 0 || nx >= side || nz >= side || seen[ni])
                continue;
            const b = { x: nx * step - map.limit, z: nz * step - map.limit };
            if (clearSegment(a, b, free)) {
                seen[ni] = 1;
                queue[tail++] = ni;
            }
        }
    }
    return goals.size === 0;
}
export function builderMove(map: BuilderMap, pos: EditorPoint, dx: number, dz: number, dt: number): EditorPoint {
    if (![dx, dz, dt].every(Number.isFinite) || dt <= 0)
        return pos;
    const obstacles = builderObstacles(map), free = (p: EditorPoint) => builderFree(map, p, obstacles);
    if (!free(pos))
        return pos;
    const step = Math.min(dt, .05) * 5 / Math.max(1, Math.hypot(dx, dz));
    const x = { x: pos.x + dx * step, z: pos.z }, a = clearSegment(pos, x, free) ? x : pos;
    const z = { x: a.x, z: a.z + dz * step };
    return clearSegment(a, z, free) ? z : a;
}
export function builderDestination(library: BuilderLibrary, mapId: string, p: EditorPoint): BuilderMap | undefined {
    const portal = library.maps.find(m => m.id === mapId)?.portals.find(g => Math.hypot(p.x - g.x, p.z - g.z) <= 1.5);
    return portal && library.maps.find(m => m.id === portal.target);
}
export function decodeBuilder(raw: string): BuilderLibrary {
    if (new TextEncoder().encode(raw).length > BUILDER_MAX_BYTES)
        throw Error('Проект слишком большой.');
    const d = JSON.parse(raw);
    if (!d || d.version !== 1 || !Array.isArray(d.maps) || d.maps.length > BUILDER_MAX_MAPS)
        throw Error('Некорректный формат World Builder v1.');
    const ids = new Set<string>();
    const maps: BuilderMap[] = d.maps.map((m: BuilderMap) => {
        if (!m || !validId(m.id) || ids.has(m.id) || typeof m.name !== 'string' || !m.name.trim() || m.name.trim().length > 64 || !BUILDER_LIMITS.some(n => n === m.limit) || !Array.isArray(m.objects) || !Array.isArray(m.portals) || m.portals.length > 12)
            throw Error('Некорректная локация или повторяющийся ID.');
        ids.add(m.id);
        const spawn = point(m.spawn, m.limit), portalIds = new Set<string>();
        const portals = m.portals.map(g => {
            if (!g || typeof g.id !== 'string' || !/^gate-[1-9][0-9]{0,4}$/.test(g.id) || portalIds.has(g.id) || !validId(g.target) || g.target === m.id)
                throw Error('Некорректный переход.');
            portalIds.add(g.id);
            return { id: g.id, target: g.target, ...point(g, m.limit) };
        });
        const objects = decodeBuilderObjects(m.objects);
        if (objects.some(o => !OUTDOOR_KINDS.some(k => k === o.kind)))
            throw Error('Допустимы только новые объекты.');
        const approach = [spawn, ...portals];
        for (let i = 0; i < approach.length; i++)
            if (approach.slice(0, i).some(p => Math.hypot(p.x - approach[i].x, p.z - approach[i].z) < 3))
                throw Error('Точки входа и переходы должны быть разнесены на 3 ед.');
        const error = validateOutdoor('clearing', objects, m.limit, [], portals, spawn);
        if (error)
            throw Error(`${m.name}: ${error}`);
        const appearance = decodeAppearance(JSON.stringify({ version: 1, zone: 'clearing', settings: m.appearance }), 'clearing');
        const map = { id: m.id, name: m.name.trim(), limit: m.limit, spawn, objects, portals, appearance, ...(m.organization === undefined ? {} : { organization: decodeOrganization(m.organization, objects) }) };
        if (!builderRoutesReachable(map))
            throw Error('Нет проходимого маршрута от старта к переходу с радиусом героя.');
        return map;
    });
    for (const map of maps)
        for (const portal of map.portals)
            if (!ids.has(portal.target))
                throw Error('Переход ведёт в отсутствующую локацию.');
    return { version: 1, maps };
}
export function encodeBuilder(library: BuilderLibrary): string { return JSON.stringify(decodeBuilder(JSON.stringify(library)), null, 2); }
export function readBuilder(storage: Pick<Storage, 'getItem'>): BuilderLibrary {
    const raw = storage.getItem(BUILDER_KEY);
    return raw === null ? emptyBuilder() : decodeBuilder(raw);
}
export function saveBuilder(library: BuilderLibrary, storage: Pick<Storage, 'setItem'>): BuilderLibrary {
    const clean = decodeBuilder(JSON.stringify(library));
    storage.setItem(BUILDER_KEY, JSON.stringify(clean));
    return clean;
}
export function removeBuilderMap(library: BuilderLibrary, id: string): BuilderLibrary {
    if (library.maps.some(m => m.portals.some(g => g.target === id)))
        throw Error('Сначала удали переходы в эту локацию.');
    return { version: 1, maps: library.maps.filter(m => m.id !== id) };
}
