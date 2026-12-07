import { type EditorObject, type EditorPoint, nextEditorId, editorObstacle } from './harborEditor.ts';
import { decodeOutdoor, encodeOutdoor, isNativeOutdoorObject, validateOutdoor } from './outdoorEditor.ts';
import { sculptDab, paintDab, strokeSamples, type BrushMode } from './terrainBrush.ts';
import { validateRelief } from './relief.ts';
import { modelAsset } from './modelCatalog.ts';
import type { BuilderMap } from './worldBuilder.ts';
export type ModelFinish = {
    tint: string;
    roughness: number;
    metalness: number;
};
export type BuilderObject = EditorObject & {
    finish?: ModelFinish;
    finishSlots?: MaterialSlotFinish[];
};
export const DEFAULT_FINISH: ModelFinish = { tint: '#ffffff', roughness: .8, metalness: 0 };
export function decodeFinish(value: unknown): ModelFinish {
    if (!value || typeof value !== 'object')
        throw Error('Некорректный материал GLB.');
    const v = value as ModelFinish;
    if (typeof v.tint !== 'string' || !/^#[0-9a-f]{6}$/i.test(v.tint) || ![v.roughness, v.metalness].every(n => Number.isFinite(n) && n >= 0 && n <= 1))
        throw Error('Некорректный материал GLB.');
    return { tint: v.tint.toLowerCase(), roughness: v.roughness, metalness: v.metalness };
}
export type MaterialSlotFinish = {
    slot: number;
    finish: ModelFinish;
};
export function decodeFinishSlots(value: unknown): MaterialSlotFinish[] {
    if (!Array.isArray(value) || value.length > 32)
        throw Error('Некорректные материалы слотов.');
    const slots = new Set<number>();
    return value.map(v => {
        if (!v || !Number.isInteger(v.slot) || v.slot < 0 || v.slot >= 128 || slots.has(v.slot))
            throw Error('Некорректный или повторяющийся слот материала.');
        slots.add(v.slot);
        return { slot: v.slot, finish: decodeFinish(v.finish) };
    }).sort((a, b) => a.slot - b.slot);
}
export function finishForSlot(o: BuilderObject, slot: number): ModelFinish | undefined {
    return o.finishSlots?.find(v => v.slot === slot)?.finish ?? o.finish;
}
export function decodeBuilderObjects(objects: BuilderObject[]): BuilderObject[] {
    const clean = decodeOutdoor('clearing', encodeOutdoor('clearing', objects));
    return clean.map((o, i) => {
        if (isNativeOutdoorObject(o))
            throw Error('Допустимы только новые объекты.');
        const { finish, finishSlots } = objects[i];
        if (finish === undefined && finishSlots === undefined)
            return o;
        if (o.kind !== 'model')
            throw Error('Материал допустим только для GLB.');
        return { ...o, ...(finish === undefined ? {} : { finish: decodeFinish(finish) }), ...(finishSlots === undefined ? {} : { finishSlots: decodeFinishSlots(finishSlots) }) };
    });
}
export const groupMembers = (objects: readonly BuilderObject[], ids: readonly string[]) => objects.filter(o => ids.includes(o.id) && o.kind !== 'relief');
export function groupPivot(objects: readonly EditorObject[]): EditorPoint {
    if (!objects.length)
        throw Error('Выбери объекты.');
    return { x: objects.reduce((n, o) => n + o.x, 0) / objects.length, z: objects.reduce((n, o) => n + o.z, 0) / objects.length };
}
export type GroupTransform = {
    dx: number;
    dz: number;
    angle: number;
    factor: number;
};
export function transformedGroup(objects: readonly BuilderObject[], transform: GroupTransform): BuilderObject[] {
    const { dx, dz, angle, factor } = transform;
    if (![dx, dz, angle, factor].every(Number.isFinite) || factor <= 0 || factor > 6 || Math.abs(angle) > Math.PI * 4 || objects.some(o => o.kind === 'relief'))
        throw Error('Некорректная трансформация группы.');
    const p = groupPivot(objects), c = Math.cos(angle), s = Math.sin(angle);
    const snap = (n: number) => Math.round(n * 100) / 100;
    return objects.map(o => {
        const x = (o.x - p.x) * factor, z = (o.z - p.z) * factor;
        const scale = snap(o.scale * factor);
        if (scale < .35 || scale > 2)
            throw Error('Масштаб каждого объекта должен быть от 0.35 до 2.');
        const rotation = (o.rotation + angle) % (2 * Math.PI);
        return { ...o, x: snap(p.x + dx + x * c + z * s), z: snap(p.z + dz - x * s + z * c), rotation, scale };
    });
}
export function checkBuilderObjects(map: BuilderMap, objects: BuilderObject[]): BuilderObject[] {
    const clean = decodeBuilderObjects(objects), error = validateOutdoor('clearing', clean, map.limit, [], map.portals, map.spawn);
    if (error)
        throw Error(error);
    return clean;
}
export function transformBuilderGroup(map: BuilderMap, ids: readonly string[], transform: GroupTransform): BuilderObject[] {
    const members = groupMembers(map.objects, ids);
    if (!members.length || members.length !== new Set(ids).size)
        throw Error('Трансформируются только выбранные объекты и покрытия.');
    const replacements = new Map(transformedGroup(members, transform).map(o => [o.id, o]));
    return checkBuilderObjects(map, map.objects.map(o => replacements.get(o.id) ?? o));
}
export type BuilderPrefab = {
    version: 1;
    name: string;
    objects: BuilderObject[];
};
export function makePrefab(objects: readonly BuilderObject[], name = 'Комплекс'): BuilderPrefab {
    if (!objects.length || objects.length > 100 || objects.some(o => o.kind === 'relief'))
        throw Error('Префаб: от 1 до 100 объектов без рельефа.');
    const pivot = groupPivot(objects);
    return decodePrefab(JSON.stringify({ version: 1, name, objects: objects.map(o => ({ ...o, x: o.x - pivot.x, z: o.z - pivot.z })) }));
}
export function decodePrefab(raw: string): BuilderPrefab {
    if (raw.length > 200000)
        throw Error('Префаб слишком большой.');
    const p = JSON.parse(raw);
    if (!p || p.version !== 1 || typeof p.name !== 'string' || !p.name.trim() || p.name.length > 64 || !Array.isArray(p.objects) || !p.objects.length || p.objects.length > 100)
        throw Error('Некорректный префаб v1.');
    const objects = decodeBuilderObjects(p.objects);
    if (objects.some(o => o.kind === 'relief' || Math.abs(o.x) > 60 || Math.abs(o.z) > 60))
        throw Error('Недопустимый объект префаба.');
    return { version: 1, name: p.name.trim(), objects };
}
export function insertPrefab(map: BuilderMap, prefab: BuilderPrefab, point: EditorPoint): {
    objects: BuilderObject[];
    ids: string[];
} {
    if (![point.x, point.z].every(Number.isFinite))
        throw Error('Некорректная точка.');
    const clean = decodePrefab(JSON.stringify(prefab)), objects = [...map.objects], ids: string[] = [];
    for (const o of clean.objects) {
        const id = nextEditorId(objects, o.kind);
        objects.push({ ...o, id, x: Math.round((point.x + o.x) * 100) / 100, z: Math.round((point.z + o.z) * 100) / 100 });
        ids.push(id);
    }
    return { objects: checkBuilderObjects(map, objects), ids };
}
export function applyBuilderStroke(map: BuilderMap, points: readonly EditorPoint[], size: number, strength: number, mode: BrushMode | 'paint', material: number): {
    objects: BuilderObject[];
    error: string | null;
} {
    if (!points.length || points.length > 4096 || points.some(p => !Number.isFinite(p.x) || !Number.isFinite(p.z)) || !Number.isFinite(size) || size < 2 || size > 8 || !['raise', 'lower', 'smooth', 'paint'].includes(mode))
        return { objects: map.objects, error: 'Некорректная траектория.' };
    let objects = map.objects, error: string | null = null, cursor = { last: points[0], carry: 0 };
    const spacing = Math.max(.5, size / 2), samples = [points[0]];
    for (const point of points.slice(1)) {
        const r = strokeSamples(cursor, point, spacing);
        cursor = r.cursor;
        samples.push(...r.points);
        if (samples.length > 160)
            return { objects: map.objects, error: 'Слишком длинный мазок.' };
    }
    // Terrain-only dabs cannot change horizontal obstacles. Validate the full map at
    // both boundaries of the transaction, not at every intermediate dab.
    const fullValidate = (next: EditorObject[]) => validateOutdoor('clearing', next, map.limit, [], map.portals, map.spawn);
    const initialError = fullValidate(objects);
    if (initialError)
        return { objects: map.objects, error: initialError };
    const foundations = [...objects.filter(o => o.kind !== 'relief' && o.kind !== 'surface').map(editorObstacle), ...objects.filter(o => o.kind === 'model' && o.collisionParts).map(o => ({ x: o.x, z: o.z, radius: (modelAsset(o.variant)?.radius ?? 2) * o.scale }))];
    const validate = (next: EditorObject[]) => validateRelief('clearing', next, map.limit, foundations, [...map.portals, map.spawn]);
    for (const point of samples) {
        if (objects.length >= 160 && mode !== 'smooth') {
            error = 'Лимит записей карты.';
            break;
        }
        const r = mode === 'paint' ? paintDab(objects, point, size, material, true, 'clearing', map.limit) : sculptDab(objects, point, size, strength, mode, true, validate);
        if (r.error) {
            error = r.error;
            continue;
        }
        const failure = validate(r.objects);
        if (failure) {
            error = failure;
            continue;
        }
        objects = r.objects;
    }
    const finalError = fullValidate(objects);
    return finalError ? { objects: map.objects, error: finalError } : { objects, error };
}
