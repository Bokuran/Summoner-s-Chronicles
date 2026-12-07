import { reliefRadius } from './relief.ts';
import type { EditorObject, EditorPoint } from './harborEditor.ts';
import { HARBOR_LAND } from './harborLayout.ts';
export const HARBOR_ROADS = [
    { width: 5.2, points: [{ x: 0, z: -20 }, { x: -.8, z: -12 }, { x: 0, z: -5 }, { x: 1, z: 5 }, { x: 2, z: 12 }, { x: 1, z: 19 }] },
    { width: 3.8, points: [{ x: -30, z: -6 }, { x: -22, z: -6 }, { x: -15, z: -6 }, { x: -7, z: -7 }, { x: 0, z: -5 }, { x: 7, z: -6 }, { x: 16, z: -8 }] },
    { width: 3.6, points: [{ x: -30, z: 4 }, { x: -22, z: 3 }, { x: -17, z: 3 }, { x: -7, z: 2 }, { x: 1, z: 5 }, { x: 8, z: 6 }, { x: 16, z: 10 }] },
    { width: 3.8, points: [{ x: -31, z: 16 }, { x: -22, z: 16 }, { x: -17, z: 16 }, { x: -8, z: 16 }, { x: 1, z: 17 }, { x: 10, z: 16 }, { x: 17, z: 13 }, { x: 17, z: -16 }] },
    { width: 3.2, points: [{ x: -21, z: -17 }, { x: -21, z: -6 }, { x: -21, z: 4 }, { x: -21, z: 16 }] },
    { width: 2.8, points: [{ x: -7, z: -7 }, { x: -7, z: 2 }, { x: -7, z: 11 }, { x: -8, z: 16 }] },
] as const;
export const STREET_NAMES = ['Главный тракт', 'Северная улица', 'Средняя улица', 'Набережная улица', 'Западная улица', 'Гильдейский переулок'] as const;
export const isTerrainObject = (o: EditorObject) => o.kind === 'road' || o.kind === 'street' || o.kind === 'surface' || o.kind === 'relief';
export const defaultStreets = (): EditorObject[] => HARBOR_ROADS.map((r, i) => ({ id: `street-base-${i}`, kind: 'street', x: r.points[0].x, z: r.points[0].z, rotation: 0, scale: 1, variant: 0 }));
export const withHarborTerrain = (objects: readonly EditorObject[]): EditorObject[] => [...objects, ...defaultStreets().filter(r => !objects.some(o => o.id === r.id))];
export function streetIndex(id: string) { return /^street-base-[0-5]$/.test(id) ? Number(id.slice(-1)) : -1; }
export function terrainName(o: EditorObject) { return o.kind === 'relief' ? 'Рельеф' : o.kind === 'street' ? STREET_NAMES[streetIndex(o.id)] ?? 'Улица' : o.kind === 'surface' ? 'Участок покрытия' : 'Мощение'; }
export type TerrainRoad = {
    width: number;
    points: EditorPoint[];
    material?: 'dirt';
};
export function terrainRoad(o: EditorObject): TerrainRoad | null {
    if (o.kind === 'street') {
        const r = HARBOR_ROADS[streetIndex(o.id)];
        if (!r || o.variant === 2)
            return null;
        const a = r.points[0], c = Math.cos(o.rotation), s = Math.sin(o.rotation);
        return { width: r.width * o.scale * (o.widthScale ?? 1), points: r.points.map(p => ({ x: o.x + o.scale * ((p.x - a.x) * c + (p.z - a.z) * s), z: o.z + o.scale * (-(p.x - a.x) * s + (p.z - a.z) * c) })), ...(o.variant === 1 ? { material: 'dirt' as const } : {}) };
    }
    if (o.kind !== 'road')
        return null;
    const dx = Math.sin(o.rotation) * 2 * o.scale, dz = Math.cos(o.rotation) * 2 * o.scale;
    return { width: 2 * o.scale * (o.widthScale ?? 1), points: [{ x: o.x - dx, z: o.z - dz }, { x: o.x + dx, z: o.z + dz }] };
}
export function terrainRoads(objects: readonly EditorObject[]): TerrainRoad[] { const all = withHarborTerrain(objects); return [...all.filter(o => o.kind === 'street'), ...all.filter(o => o.kind === 'road')].map(terrainRoad).filter((r): r is TerrainRoad => r !== null); }
export function surfaceSize(o: EditorObject) { return { width: 4 * o.scale * (o.widthScale ?? 1), length: 4 * o.scale }; }
export function surfaceContains(o: EditorObject, p: EditorPoint) { const dx = p.x - o.x, dz = p.z - o.z, c = Math.cos(o.rotation), s = Math.sin(o.rotation), { width, length } = surfaceSize(o); return Math.abs(dx * c - dz * s) <= width / 2 && Math.abs(dx * s + dz * c) <= length / 2; }
export function roadContains(r: TerrainRoad, p: EditorPoint) { return r.points.slice(1).some((b, i) => { const a = r.points[i], dx = b.x - a.x, dz = b.z - a.z, l = dx * dx + dz * dz, t = l ? Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.z - a.z) * dz) / l)) : 0; return Math.hypot(p.x - a.x - t * dx, p.z - a.z - t * dz) <= r.width / 2; }); }
export function terrainHit(objects: readonly EditorObject[], p: EditorPoint) {
    if (p.x < HARBOR_LAND.left || p.x > HARBOR_LAND.right || p.z < HARBOR_LAND.north || p.z > HARBOR_LAND.south)
        return null;
    const all = withHarborTerrain(objects), reversed = [...all].reverse();
    const hit = (o: EditorObject) => { const r = terrainRoad(o); return r !== null && roadContains(r, p); };
    return reversed.find(o => o.kind === 'surface' && surfaceContains(o, p))?.id ?? reversed.find(o => o.kind === 'street' && o.variant === 1 && hit(o))?.id ?? reversed.find(o => o.kind === 'road' && hit(o))?.id ?? reversed.find(o => o.kind === 'street' && hit(o))?.id ?? null;
}
export function terrainBounds(o: EditorObject) {
    if (o.kind === 'relief') {
        const r = reliefRadius(o);
        return { left: o.x - r, right: o.x + r, north: o.z - r, south: o.z + r };
    }
    if (o.kind === 'surface') {
        const { width, length } = surfaceSize(o), c = Math.abs(Math.cos(o.rotation)), s = Math.abs(Math.sin(o.rotation)), x = (width * c + length * s) / 2, z = (width * s + length * c) / 2;
        return { left: o.x - x, right: o.x + x, north: o.z - z, south: o.z + z };
    }
    const r = terrainRoad(o.kind === 'street' && o.variant === 2 ? { ...o, variant: 0 } : o);
    if (!r)
        return { left: o.x, right: o.x, north: o.z, south: o.z };
    return { left: Math.min(...r.points.map(p => p.x)) - r.width / 2, right: Math.max(...r.points.map(p => p.x)) + r.width / 2, north: Math.min(...r.points.map(p => p.z)) - r.width / 2, south: Math.max(...r.points.map(p => p.z)) + r.width / 2 };
}
export function terrainSignature(objects: readonly EditorObject[]) { return JSON.stringify(objects.filter(o => isTerrainObject(o) || o.kind === 'cottage' || o.kind === 'service')); }
