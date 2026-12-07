import { modelAsset } from './modelCatalog.ts';
import { obstacleBounds, obstacleContains, obstaclesOverlap, type CollisionObstacle } from './collisionShapes.ts';
import { supportsRelief, validRelief, validateRelief } from './relief.ts';
import { decodeEditor, editorObstacle, nextEditorId, type EditorObject, type EditorPoint } from './harborEditor.ts';
import { terrainBounds, surfaceContains } from './harborTerrain.ts';
export const OUTDOOR_ZONES = ['clearing', 'forest', 'city2', 'valley', 'grove', 'ridge'] as const;
export type OutdoorZone = typeof OUTDOOR_ZONES[number];
export const isOutdoorEditorZone = (zone: string): zone is OutdoorZone => OUTDOOR_ZONES.some(z => z === zone);
export const outdoorKey = (zone: OutdoorZone) => `card-game-v2.zone-layout.v1.${zone}`;
export const OUTDOOR_KINDS = ['tree', 'rock', 'bench', 'planter', 'cottage', 'lamp', 'barrel', 'crate', 'bush', 'fence', 'model', 'surface', 'relief'] as const;
export const isNativeOutdoorObject = (o: EditorObject) => /^native-(tree|rock)-[0-9]+$/.test(o.id);
export function encodeOutdoor(zone: OutdoorZone, objects: readonly EditorObject[]) { return JSON.stringify({ version: objects.some(o => o.collisionParts !== undefined) ? 5 : objects.some(o => o.kind === 'relief' && o.brush) ? 4 : objects.some(o => o.kind === 'relief') ? 3 : objects.some(o => isNativeOutdoorObject(o) || o.kind === 'rock') ? 2 : 1, zone, objects }, null, 2); }
export function decodeOutdoor(zone: OutdoorZone, raw: string): EditorObject[] {
    if (raw.length > 200000)
        throw Error('Файл слишком большой.');
    const d = JSON.parse(raw);
    if (!d || ![1, 2, 3, 4, 5].includes(d.version) || d.zone !== zone || !Array.isArray(d.objects) || d.objects.length > 160)
        throw Error('Файл другой локации или неподдерживаемый формат.');
    if (d.version === 5 && !d.objects.some((o: EditorObject) => o?.collisionParts !== undefined))
        throw Error('JSON v5 требует составную коллизию.');
    const custom: EditorObject[] = [], native: EditorObject[] = [], relief: EditorObject[] = [], ids = new Set<string>();
    for (const o of d.objects) {
        if (!o || typeof o.id !== 'string' || ids.has(o.id))
            throw Error('Некорректный или повторяющийся ID.');
        ids.add(o.id);
        if (o.collisionParts !== undefined && (d.version !== 5 || o.kind !== 'model'))
            throw Error('Составная коллизия допустима только для GLB (JSON v5).');
        if (o.kind === 'relief') {
            if ((d.version < 3 || o.brush !== undefined && d.version < 4) || !supportsRelief(zone) || o.id.length > 60 || !/^custom-relief-[0-9]+$/.test(o.id) || ![o.x, o.z, o.rotation, o.scale, o.variant].every(Number.isFinite) || !validRelief(o))
                throw Error('Некорректный рельеф.');
            relief.push({ id: o.id, kind: 'relief', x: o.x, z: o.z, rotation: 0, scale: o.scale, variant: o.variant, ...(o.brush === true ? { brush: true as const } : {}) });
        }
        else if (o.brush !== undefined) {
            throw Error('Кисть допустима только для рельефа.');
        }
        else if (isNativeOutdoorObject(o)) {
            if (d.version < 2 || !o.id.startsWith(`native-${o.kind}-`) || o.variant !== 0 || (o.hidden !== undefined && o.hidden !== true))
                throw Error('Некорректный исходный объект.');
            native.push(o);
        }
        else {
            if (!OUTDOOR_KINDS.some(k => k === o.kind) || !o.id.startsWith(`custom-${o.kind}-`) || o.hidden !== undefined)
                throw Error('Допустимы только объекты этой локации.');
            custom.push(o);
        }
    }
    const decode = (objects: EditorObject[]) => decodeEditor(JSON.stringify({ version: objects.some(o => o.collisionParts !== undefined) ? 2 : 1, zone: 'city', objects }));
    const clean = new Map([...decode(custom), ...decode(native), ...relief].map(o => [o.id, o]));
    return d.objects.map((o: EditorObject) => ({ ...clean.get(o.id)!, ...(o.hidden ? { hidden: true } : {}) }));
}
export const outdoorTerrainHit = (objects: readonly EditorObject[], p: EditorPoint) => [...objects].reverse().find(o => o.kind === 'surface' && surfaceContains(o, p))?.id ?? null;
export type OutdoorCircle = CollisionObstacle & {
    kind?: string;
};
export function nativeOutdoorObjects(base: readonly OutdoorCircle[]): EditorObject[] {
    return base.flatMap((o, i) => o.kind === 'tree' || o.kind === 'rock' ? [{ id: `native-${o.kind}-${i}`, kind: o.kind, x: o.x, z: o.z, rotation: 0, scale: 1, variant: 0 }] : []);
}
export function outdoorEditorView(base: readonly OutdoorCircle[], changes: readonly EditorObject[]): EditorObject[] {
    const edits = new Map(changes.filter(isNativeOutdoorObject).map(o => [o.id, o]));
    return [...nativeOutdoorObjects(base).map(o => edits.get(o.id) ?? o).filter(o => !o.hidden), ...changes.filter(o => !isNativeOutdoorObject(o))].map(o => ({ ...o }));
}
const sameNative = (a: EditorObject, b: EditorObject) => a.x === b.x && a.z === b.z && a.scale === b.scale && a.rotation === b.rotation && !a.hidden;
export function outdoorSceneChanges(base: readonly OutdoorCircle[], objects: readonly EditorObject[]): EditorObject[] {
    const defaults = nativeOutdoorObjects(base), byId = new Map(objects.map(o => [o.id, o]));
    const edits = defaults.flatMap(o => { const e = byId.get(o.id); return !e ? [{ ...o, hidden: true }] : sameNative(e, o) && e.kind === o.kind && e.variant === o.variant ? [] : [e]; });
    return [...edits, ...objects.filter(o => !defaults.some(b => b.id === o.id))];
}
export function outdoorObjectObstacle(base: readonly OutdoorCircle[], o: EditorObject) {
    const original = isNativeOutdoorObject(o) ? base[Number(o.id.split('-').at(-1))] : undefined;
    const collision = editorObstacle(o);
    return { ...collision, radius: original ? original.radius * o.scale : collision.radius };
}
export function outdoorObstacles<T extends OutdoorCircle>(base: readonly T[], changes: readonly EditorObject[]) {
    const edits = new Map(changes.filter(isNativeOutdoorObject).map(o => [o.id, o]));
    return [...base.flatMap<T | ReturnType<typeof outdoorObjectObstacle>>((b, i) => { const e = edits.get(`native-${b.kind}-${i}`); return !e ? [b] : e.hidden ? [] : [outdoorObjectObstacle(base, e)]; }), ...changes.filter(o => !isNativeOutdoorObject(o) && o.kind !== 'surface' && o.kind !== 'relief').map(o => outdoorObjectObstacle(base, o))];
}
// Preserve canonical routes and prevent newly introduced overlaps. Original overlaps are grandfathered.
export function validateOutdoor(zone: OutdoorZone, objects: readonly EditorObject[], limit: number, base: readonly OutdoorCircle[], required: readonly EditorPoint[], entry: EditorPoint, player?: EditorPoint): string | null {
    let clean: EditorObject[];
    try {
        clean = decodeOutdoor(zone, encodeOutdoor(zone, objects));
    }
    catch (e) {
        return e instanceof Error ? e.message : 'Некорректная карта.';
    }
    const originals = nativeOutdoorObjects(base), all = outdoorObstacles(base, clean);
    const foundations = [...all, ...clean.filter(o => o.kind === 'model' && o.collisionParts).map(o => ({ x: o.x, z: o.z, radius: (modelAsset(o.variant)?.radius ?? 2) * o.scale }))];
    const heightError = validateRelief(zone, clean, limit, foundations, [...required, entry]);
    if (heightError)
        return heightError;
    const edits = new Map(clean.filter(isNativeOutdoorObject).map(o => [o.id, o]));
    for (const o of clean) {
        const original = originals.find(b => b.id === o.id);
        if (isNativeOutdoorObject(o) && (!original || original.kind !== o.kind))
            return 'Неизвестный исходный объект этой карты.';
        if (o.kind === 'relief' || o.hidden || original && o.x === original.x && o.z === original.z && o.scale === original.scale)
            continue;
        if (o.kind === 'surface') {
            const b = terrainBounds(o);
            if (b.left < -limit || b.right > limit || b.north < -limit || b.south > limit)
                return 'Покрытие выходит за границы карты.';
            continue;
        }
        const r = outdoorObjectObstacle(base, o);
        const bounds = obstacleBounds(r);
        if (Math.abs(o.x) > limit || Math.abs(o.z) > limit || bounds.left < -limit || bounds.right > limit || bounds.north < -limit || bounds.south > limit)
            return 'Объект выходит за границы карты.';
        const others = [...base.flatMap((b, i) => { const id = `native-${b.kind}-${i}`, e = edits.get(id); return id === o.id || e?.hidden ? [] : [e ? outdoorObjectObstacle(base, e) : b]; }), ...clean.filter(b => b.id !== o.id && !isNativeOutdoorObject(b) && b.kind !== 'surface' && b.kind !== 'relief').map(b => outdoorObjectObstacle(base, b))];
        if (others.some(b => obstaclesOverlap(b, r)))
            return 'Объект пересекается с существующей постройкой или декором.';
        if ([...required, entry].some(p => obstacleContains(p, r, 2.5)))
            return 'Объект слишком близко к ресурсу, зверю или сюжетной точке.';
    }
    const free = (p: EditorPoint, obs: readonly OutdoorCircle[]) => Math.abs(p.x) <= limit && Math.abs(p.z) <= limit && !obs.some(o => obstacleContains(p, o, .42));
    if (player && !free(player, all))
        return 'Объект перекрывает героя.';
    if (free(entry, base) && !free(entry, all))
        return 'Перекрыта точка входа.';
    if (!clean.some(o => o.kind !== 'surface' && o.kind !== 'relief'))
        return null;
    const step = .25, side = Math.round(limit * 2 / step) + 1;
    const index = (p: EditorPoint) => Math.round((p.z + limit) / step) * side + Math.round((p.x + limit) / step);
    const flood = (obs: readonly OutdoorCircle[]) => {
        const seen = new Uint8Array(side * side), q = new Int32Array(side * side);
        let head = 0, tail = 0;
        const push = (x: number, z: number) => {
            if (x < 0 || z < 0 || x >= side || z >= side)
                return;
            const i = z * side + x;
            if (!seen[i] && free({ x: x * step - limit, z: z * step - limit }, obs)) {
                seen[i] = 1;
                q[tail++] = i;
            }
        };
        const i = index(entry);
        push(i % side, Math.floor(i / side));
        while (head < tail) {
            const k = q[head++], x = k % side, z = Math.floor(k / side);
            push(x - 1, z);
            push(x + 1, z);
            push(x, z - 1);
            push(x, z + 1);
        }
        return seen;
    };
    const before = flood(base), after = flood(all);
    if (player && before[index(player)] && !after[index(player)])
        return 'Герой отрезан от основного маршрута.';
    for (const p of required) {
        if (free(p, base) && !free(p, all))
            return 'Перекрыта обязательная точка.';
        // Preserve all originally reachable approach cells within interaction distance.
        for (let dx = -2; dx <= 2; dx += .5)
            for (let dz = -2; dz <= 2; dz += .5) {
                const a = { x: p.x + dx, z: p.z + dz };
                if (Math.hypot(dx, dz) > 2 || Math.abs(a.x) > limit || Math.abs(a.z) > limit)
                    continue;
                const i = index(a);
                if (before[i] && !after[i])
                    return 'Перекрыт обязательный маршрут.';
            }
    }
    return null;
}
export function surfaceStamp(objects: readonly EditorObject[], p: EditorPoint, size: number, material: number, grid: boolean): EditorObject {
    const step = grid ? 2 : 100;
    return { id: nextEditorId(objects, 'surface'), kind: 'surface', x: Math.round(p.x * step) / step, z: Math.round(p.z * step) / step, rotation: 0, scale: Math.max(.5, Math.min(2, size / 4)), variant: Math.max(0, Math.min(2, Math.round(material))) };
}
export function outdoorSurfaceAt(objects: readonly EditorObject[], p: EditorPoint) { return [...objects].reverse().find(o => o.kind === 'surface' && surfaceContains(o, p))?.variant; }
