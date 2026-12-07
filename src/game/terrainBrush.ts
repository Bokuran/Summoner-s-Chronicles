import { type EditorObject, type EditorPoint, isProtectedEditorObject } from './harborEditor.ts';
import { reliefAmplitude, reliefRadius, reliefObjects, reliefStamp } from './relief.ts';
import { terrainBounds } from './harborTerrain.ts';
import { HARBOR_LAND } from './harborLayout.ts';
import { isNativeOutdoorObject, surfaceStamp } from './outdoorEditor.ts';
export type BrushMode = 'raise' | 'lower' | 'smooth';
export type StrokeCursor = {
    last: EditorPoint;
    carry: number;
};
// Arc-length resampling, independent of pointer event rate on the same path.
export function strokeSamples(cursor: StrokeCursor, end: EditorPoint, spacing: number): {
    cursor: StrokeCursor;
    points: EditorPoint[];
} {
    const dx = end.x - cursor.last.x, dz = end.z - cursor.last.z, length = Math.hypot(dx, dz);
    if (!Number.isFinite(length) || !Number.isFinite(spacing) || spacing < .25 || length > 160)
        return { cursor: { last: end, carry: 0 }, points: [] };
    if (length < 1e-9)
        return { cursor, points: [] };
    const points: EditorPoint[] = [];
    let distance = spacing - cursor.carry;
    for (; distance <= length + 1e-9; distance += spacing) {
        const t = Math.min(1, distance / length);
        points.push({ x: cursor.last.x + dx * t, z: cursor.last.z + dz * t });
    }
    return { cursor: { last: end, carry: Math.max(0, length + spacing - distance) }, points };
}
export function sculptDab(objects: EditorObject[], p: EditorPoint, radius: number, strength: number, mode: BrushMode, grid: boolean, validate: (next: EditorObject[]) => string | null): {
    objects: EditorObject[];
    error: string | null;
} {
    if (![p.x, p.z, radius, strength].every(Number.isFinite) || radius < 2 || radius > 8 || strength < .025 || strength > .25)
        return { objects, error: 'Некорректные параметры кисти.' };
    if (mode === 'smooth') {
        // Dampen nearby signed contributions towards zero; never increase the conservative slope budget.
        const next = objects.flatMap(o => {
            if (o.kind !== 'relief')
                return [o];
            const d = Math.hypot(o.x - p.x, o.z - p.z), influence = Math.max(0, 1 - d / (radius + reliefRadius(o)));
            if (!influence)
                return [o];
            const magnitude = Math.round(Math.max(0, Math.abs(o.variant) - 4 * strength * influence) * 10) / 10;
            if (magnitude === Math.abs(o.variant))
                return [o];
            return magnitude ? [{ ...o, variant: Math.sign(o.variant) * magnitude, brush: true as const }] : [];
        });
        const error = validate(next);
        return { objects: error ? objects : next, error };
    }
    const stamps = reliefObjects(objects);
    if (stamps.length >= 96)
        return { objects, error: 'Лимит: 96 участков рельефа.' };
    const item = { ...reliefStamp(objects, p, radius, strength, grid), brush: true as const };
    const neighbors = stamps.filter(o => Math.hypot(o.x - item.x, o.z - item.z) < radius + reliefRadius(o));
    const load = (o: EditorObject) => Math.abs(reliefAmplitude(o)) / reliefRadius(o);
    let available = .25 - neighbors.reduce((sum, o) => sum + load(o), 0);
    for (const o of neighbors) {
        const other = stamps.filter(b => Math.hypot(b.x - o.x, b.z - o.z) < reliefRadius(b) + reliefRadius(o));
        available = Math.min(available, .25 - other.reduce((sum, b) => sum + load(b), 0));
    }
    const magnitude = Math.floor(Math.min(strength, Math.max(0, available) * radius) * 40 + 1e-8) / 10;
    if (magnitude < .1)
        return { objects, error: 'Предел уклона. Используй сглаживание.' };
    const next = [...objects, { ...item, variant: (mode === 'lower' ? -1 : 1) * magnitude }];
    const error = validate(next);
    return { objects: error ? objects : next, error };
}
export function paintDab(objects: EditorObject[], p: EditorPoint, size: number, material: number, grid: boolean, zone: string, limit: number): {
    objects: EditorObject[];
    error: string | null;
} {
    if (![p.x, p.z, size, material, limit].every(Number.isFinite) || size < 2 || size > 8 || ![0, 1, 2].includes(material))
        return { objects, error: 'Некорректные параметры покрытия.' };
    if (objects.filter(o => !isProtectedEditorObject(o) && o.kind !== 'street' && o.kind !== 'relief' && !isNativeOutdoorObject(o)).length >= 100)
        return { objects, error: 'Лимит: 100 объектов декора и покрытия.' };
    const item = surfaceStamp(objects, p, size, material, grid), b = terrainBounds(item);
    const bounds = zone === 'city' ? HARBOR_LAND : { left: -limit, right: limit, north: -limit, south: limit };
    if (b.left < bounds.left || b.right > bounds.right || b.north < bounds.north || b.south > bounds.south)
        return { objects, error: 'Покрытие выходит за границы суши.' };
    if (reliefObjects(objects).some(o => Math.hypot(o.x - item.x, o.z - item.z) < reliefRadius(o) + Math.hypot(size / 2, size / 2)))
        return { objects, error: 'Плоское покрытие не должно пересекать рельеф.' };
    const top = [...objects].reverse().find(o => o.kind === 'surface' && Math.hypot(o.x - item.x, o.z - item.z) < size);
    if (top && top.variant === item.variant && top.x === item.x && top.z === item.z && top.scale === item.scale && top.rotation === 0 && (top.widthScale ?? 1) === 1)
        return { objects, error: null };
    return { objects: [...objects, item], error: null };
}
