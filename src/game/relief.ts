import type { EditorObject, EditorPoint } from './harborEditor.ts';
export const RELIEF_ZONES = ['clearing', 'forest', 'valley', 'grove', 'ridge'] as const;
export const supportsRelief = (zone: string) => RELIEF_ZONES.some(z => z === zone);
export const reliefRadius = (o: EditorObject) => 4 * o.scale;
export const reliefAmplitude = (o: EditorObject) => o.variant / 4;
export const reliefObjects = (objects: readonly EditorObject[]) => objects.filter(o => o.kind === 'relief');
// Compact C1-continuous polynomial. With a local sum of |height|/radius <= 1/4,
// maximum gradient is 8/(3*sqrt(3)) * .25 < .385. All terrain remains walkable in XZ.
export function reliefHeight(stamps: readonly EditorObject[], p: EditorPoint): number {
    let y = 0;
    for (const o of stamps) {
        if (o.kind !== 'relief')
            continue;
        const r = reliefRadius(o), q = ((p.x - o.x) ** 2 + (p.z - o.z) ** 2) / (r * r);
        if (q < 1)
            y += reliefAmplitude(o) * (1 - q) ** 2;
    }
    return y;
}
export function reliefHit(objects: readonly EditorObject[], p: EditorPoint) {
    return [...objects].reverse().find(o => o.kind === 'relief' && Math.hypot(p.x - o.x, p.z - o.z) <= reliefRadius(o))?.id ?? null;
}
export function validRelief(o: EditorObject) {
    return o.kind === 'relief' && o.rotation === 0 && o.scale >= .5 && o.scale <= 2 && (o.brush === true ? Math.abs(o.variant * 10 - Math.round(o.variant * 10)) < 1e-8 : o.brush === undefined && Number.isInteger(o.variant)) && Math.abs(o.variant) <= reliefRadius(o) && o.variant !== 0 && o.widthScale === undefined && o.assetHash === undefined && o.hidden === undefined && o.collisionRadius === undefined && o.collisionParts === undefined;
}
export function reliefStamp(objects: readonly EditorObject[], p: EditorPoint, radius: number, amount: number, grid: boolean): EditorObject {
    const scale = Math.max(.5, Math.min(2, radius / 4)), max = Math.floor(scale * 4), step = grid ? 2 : 100;
    let n = 1;
    while (objects.some(o => o.id === `custom-relief-${n}`))
        n++;
    return { id: `custom-relief-${n}`, kind: 'relief', x: Math.round(p.x * step) / step, z: Math.round(p.z * step) / step, rotation: 0, scale, variant: Math.sign(amount || 1) * Math.max(1, Math.min(max, Math.round(Math.abs(amount) * 4))) };
}
// Foundations and interaction approaches stay flat; the rectangular water/ruin footprints
// use conservative enclosing circles. Surface stamps are flat in this version.
export function validateRelief(zone: string, objects: readonly EditorObject[], limit: number, foundations: readonly (EditorPoint & {
    radius: number;
})[], required: readonly EditorPoint[]): string | null {
    const stamps = reliefObjects(objects);
    if (!stamps.length)
        return null;
    if (!supportsRelief(zone) || stamps.length > 96 || stamps.filter(o => !o.brush).length > 32)
        return 'Рельеф доступен только на природных картах (до 96 участков, из них до 32 обычных штампов).';
    const landmarks = zone === 'valley' ? [{ x: -14, z: 8, radius: 6.4 }] : zone === 'forest' ? [{ x: 7, z: -13, radius: 5.7 }, { x: -17, z: -18, radius: 1.5 }, { x: -22, z: 14, radius: 1.5 }, { x: 22, z: -19, radius: 1.5 }] : zone === 'grove' ? [{ x: 0, z: -13, radius: 1.5 }] : zone === 'ridge' ? [{ x: 16, z: -19, radius: 1.5 }] : [];
    for (const o of stamps) {
        if (!validRelief(o))
            return 'Недопустимый уклон или размер рельефа.';
        const r = reliefRadius(o);
        if (Math.abs(o.x) + r > limit - 2 || Math.abs(o.z) + r > limit - 2)
            return 'Рельеф должен быть вдали от границы карты.';
        const nearby = stamps.filter(b => b.id !== o.id && Math.hypot(b.x - o.x, b.z - o.z) < r + reliefRadius(b));
        if (!o.brush && nearby.some(b => !b.brush))
            return 'Обычные штампы рельефа не должны пересекаться.';
        // Conservative bound: every point inside o can only receive contributions from these supports.
        if ([o, ...nearby].reduce((sum, b) => sum + Math.abs(reliefAmplitude(b)) / reliefRadius(b), 0) > .25 + 1e-9)
            return 'Суммарный уклон слишком велик. Уменьши силу или сгладь рельеф.';
        if ([...foundations, ...landmarks, ...required.map(p => ({ ...p, radius: 2 }))].some(p => Math.hypot(p.x - o.x, p.z - o.z) < r + p.radius))
            return 'Оставь ровную землю рядом с постройкой, ресурсом, декором или сюжетной точкой.';
        if (objects.some(p => p.kind === 'surface' && Math.hypot(p.x - o.x, p.z - o.z) < r + Math.hypot(2 * p.scale * (p.widthScale ?? 1), 2 * p.scale)))
            return 'Рельеф не должен пересекать плоское покрытие.';
    }
    return null;
}
