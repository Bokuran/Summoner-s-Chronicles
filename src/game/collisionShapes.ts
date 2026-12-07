// Static XZ footprints in normalized model units (before the editor instance transform).
export type CollisionPoint = {
    x: number;
    z: number;
};
export type CollisionPart = CollisionPoint & ({
    shape: 'circle';
    radius: number;
} | {
    shape: 'box';
    halfX: number;
    halfZ: number;
    rotation: number;
});
export type CollisionObstacle = CollisionPoint & {
    radius: number;
    parts?: readonly CollisionPart[];
};
export const MAX_COLLISION_PARTS = 6;
const inRange = (v: unknown, min: number, max: number): v is number => typeof v === 'number' && Number.isFinite(v) && v >= min && v <= max;
export function decodeCollisionParts(value: unknown): CollisionPart[] {
    if (!Array.isArray(value) || value.length < 1 || value.length > MAX_COLLISION_PARTS)
        throw Error('Коллизия GLB: от 1 до 6 фигур.');
    return value.map(p => {
        if (!p || typeof p !== 'object' || !inRange(p.x, -5, 5) || !inRange(p.z, -5, 5))
            throw Error('Смещение коллизии: от -5 до 5.');
        if (p.shape === 'circle' && inRange(p.radius, .25, 5))
            return { shape: 'circle', x: p.x, z: p.z, radius: p.radius };
        if (p.shape === 'box' && inRange(p.halfX, .125, 5) && inRange(p.halfZ, .125, 5) && inRange(p.rotation, -Math.PI * 2, Math.PI * 2))
            return { shape: 'box', x: p.x, z: p.z, halfX: p.halfX, halfZ: p.halfZ, rotation: p.rotation };
        throw Error('Некорректная форма или размер коллизии GLB.');
    });
}
// Three.js positive Y rotation maps local +X toward world -Z.
const rotate = (p: CollisionPoint, angle: number) => ({ x: p.x * Math.cos(angle) + p.z * Math.sin(angle), z: -p.x * Math.sin(angle) + p.z * Math.cos(angle) });
export function worldCollisionParts(parts: readonly CollisionPart[], object: CollisionPoint & {
    rotation: number;
    scale: number;
}): CollisionPart[] {
    return parts.map(p => {
        const v = rotate(p, object.rotation), center = { x: object.x + v.x * object.scale, z: object.z + v.z * object.scale };
        return p.shape === 'circle' ? { ...p, ...center, radius: p.radius * object.scale } : { ...p, ...center, halfX: p.halfX * object.scale, halfZ: p.halfZ * object.scale, rotation: p.rotation + object.rotation };
    });
}
export const partRadius = (p: CollisionPart) => p.shape === 'circle' ? p.radius : Math.hypot(p.halfX, p.halfZ);
export function collisionRadiusAt(parts: readonly CollisionPart[], center: CollisionPoint) {
    return Math.max(...parts.map(p => Math.hypot(p.x - center.x, p.z - center.z) + partRadius(p)));
}
export function obstacleParts(o: CollisionObstacle): readonly CollisionPart[] {
    return o.parts ?? [{ shape: 'circle', x: o.x, z: o.z, radius: o.radius }];
}
export function partContains(p: CollisionPoint, part: CollisionPart, padding = 0): boolean {
    const offset = { x: p.x - part.x, z: p.z - part.z };
    if (part.shape === 'circle')
        return Math.hypot(offset.x, offset.z) < part.radius + padding;
    const local = rotate(offset, -part.rotation), dx = Math.abs(local.x) - part.halfX, dz = Math.abs(local.z) - part.halfZ;
    // Signed distance to a rectangle, including rounded corners for a circular actor.
    return Math.hypot(Math.max(0, dx), Math.max(0, dz)) + Math.min(0, Math.max(dx, dz)) < padding;
}
export function obstacleContains(p: CollisionPoint, o: CollisionObstacle, padding = 0) {
    if (Math.hypot(p.x - o.x, p.z - o.z) >= o.radius + padding)
        return false;
    return !o.parts || o.parts.some(part => partContains(p, part, padding));
}
export function partBounds(p: CollisionPart) {
    const x = p.shape === 'circle' ? p.radius : Math.abs(Math.cos(p.rotation)) * p.halfX + Math.abs(Math.sin(p.rotation)) * p.halfZ;
    const z = p.shape === 'circle' ? p.radius : Math.abs(Math.sin(p.rotation)) * p.halfX + Math.abs(Math.cos(p.rotation)) * p.halfZ;
    return { left: p.x - x, right: p.x + x, north: p.z - z, south: p.z + z };
}
export function obstacleBounds(o: CollisionObstacle) {
    const bounds = obstacleParts(o).map(partBounds);
    return { left: Math.min(...bounds.map(b => b.left)), right: Math.max(...bounds.map(b => b.right)), north: Math.min(...bounds.map(b => b.north)), south: Math.max(...bounds.map(b => b.south)) };
}
function partsOverlap(a: CollisionPart, b: CollisionPart): boolean {
    if (a.shape === 'circle')
        return partContains(a, b, a.radius);
    if (b.shape === 'circle')
        return partContains(b, a, b.radius);
    const axes = (p: typeof a) => [rotate({ x: 1, z: 0 }, p.rotation), rotate({ x: 0, z: 1 }, p.rotation)];
    const ax = axes(a), bx = axes(b), dot = (p: CollisionPoint, q: CollisionPoint) => p.x * q.x + p.z * q.z;
    const delta = { x: b.x - a.x, z: b.z - a.z };
    return [...ax, ...bx].every(axis => Math.abs(dot(delta, axis)) < Math.abs(dot(ax[0], axis)) * a.halfX + Math.abs(dot(ax[1], axis)) * a.halfZ + Math.abs(dot(bx[0], axis)) * b.halfX + Math.abs(dot(bx[1], axis)) * b.halfZ);
}
export function obstaclesOverlap(a: CollisionObstacle, b: CollisionObstacle) {
    if (Math.hypot(a.x - b.x, a.z - b.z) >= a.radius + b.radius)
        return false;
    if (!a.parts && !b.parts)
        return true;
    return obstacleParts(a).some(p => obstacleParts(b).some(q => partsOverlap(p, q)));
}
// World-space outline, shared by the 3D editor and numerical tests.
export function partOutline(part: CollisionPart): CollisionPoint[] {
    if (part.shape === 'circle')
        return Array.from({ length: 48 }, (_, i) => ({ x: part.x + Math.cos(i / 48 * Math.PI * 2) * part.radius, z: part.z + Math.sin(i / 48 * Math.PI * 2) * part.radius }));
    return [[-part.halfX, -part.halfZ], [part.halfX, -part.halfZ], [part.halfX, part.halfZ], [-part.halfX, part.halfZ]].map(([x, z]) => { const p = rotate({ x, z }, part.rotation); return { x: p.x + part.x, z: p.z + part.z }; });
}
