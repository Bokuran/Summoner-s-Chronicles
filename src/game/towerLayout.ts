import type { Point } from './world.ts';
export type RoomRole = 'entry' | 'hall' | 'passage' | 'alcove' | 'boss';
type PassageAxis = 'x' | 'z';
type RoomBounds = {
    left: number;
    right: number;
    north: number;
    south: number;
};
type TowerPassage = RoomBounds & {
    role: 'passage';
    axis: PassageAxis;
};
export type TowerRoom = TowerPassage | (RoomBounds & {
    role: Exclude<RoomRole, 'passage'>;
});
export type TowerWall = {
    a: Point;
    b: Point;
};
export type TowerArch = Point & {
    axis: PassageAxis;
    span: number;
};
export type TowerTheme = 'runes' | 'obsidian' | 'ice' | 'forge' | 'thorns' | 'tides' | 'archive' | 'engine' | 'eclipse' | 'sanctum';
export type TowerLayout = {
    theme: TowerTheme;
    limit: number;
    rooms: readonly TowerRoom[];
    cells: readonly TowerRoom[];
    walls: readonly TowerWall[];
    arches: readonly TowerArch[];
    finish: 'seals' | 'echo';
    floor: number;
    stone: number;
    glow: number;
};
const room = (role: Exclude<RoomRole, 'passage'>, left: number, right: number, north: number, south: number): TowerRoom => ({ role, left, right, north, south });
const passage = (axis: PassageAxis, left: number, right: number, north: number, south: number): TowerPassage => ({ role: 'passage', axis, left, right, north, south });
const contains = (r: TowerRoom, p: Point) => p.x >= r.left && p.x <= r.right && p.z >= r.north && p.z <= r.south;
// Arch supports sit on the closest opposing wall edges in the narrow part of an authored passage.
function passageArch(p: TowerPassage, walls: readonly TowerWall[]): TowerArch | undefined {
    const alongX = p.axis === 'x', start = alongX ? p.left : p.north, end = alongX ? p.right : p.south;
    const cross = alongX ? (p.north + p.south) / 2 : (p.left + p.right) / 2;
    const axis = p.axis, other = alongX ? 'z' : 'x';
    const sides = walls.filter(w => w.a[other] === w.b[other] && w.b[axis] > start && w.a[axis] < end);
    const cuts = [...new Set([start, end, ...sides.flatMap(w => [w.a[axis], w.b[axis]])].filter(k => k >= start && k <= end))].sort((a, b) => a - b);
    let arch: TowerArch | undefined, closest = Infinity;
    for (let i = 1; i < cuts.length; i++) {
        if (cuts[i] - cuts[i - 1] < .35)
            continue;
        const along = (cuts[i] + cuts[i - 1]) / 2;
        let low = -Infinity, high = Infinity;
        for (const edge of sides) {
            if (along <= edge.a[axis] || along >= edge.b[axis])
                continue;
            const across = edge.a[other];
            if (across < cross)
                low = Math.max(low, across);
            if (across > cross)
                high = Math.min(high, across);
        }
        if (!Number.isFinite(low) || !Number.isFinite(high))
            continue;
        const span = high - low, distance = Math.abs(along - (start + end) / 2);
        if (!arch || span < arch.span || (span === arch.span && distance < closest)) {
            arch = { x: alongX ? along : (low + high) / 2, z: alongX ? (low + high) / 2 : along, axis, span };
            closest = distance;
        }
    }
    return arch;
}
// Split the union at each edge so corridor overlaps do not create double floors or interior walls.
function layout(theme: TowerTheme, floor: number, stone: number, glow: number, rooms: readonly TowerRoom[]): TowerLayout {
    const xs = [...new Set(rooms.flatMap(r => [r.left, r.right]))].sort((a, b) => a - b);
    const zs = [...new Set(rooms.flatMap(r => [r.north, r.south]))].sort((a, b) => a - b);
    const cells: TowerRoom[] = [], walls: TowerWall[] = [];
    const occupied = xs.slice(0, -1).map((left, i) => zs.slice(0, -1).map((north, j) => rooms.find(r => contains(r, { x: (left + xs[i + 1]) / 2, z: (north + zs[j + 1]) / 2 }))));
    for (let i = 0; i < xs.length - 1; i++)
        for (let j = 0; j < zs.length - 1; j++) {
            const owner = occupied[i][j];
            if (!owner)
                continue;
            const [left, right] = [xs[i], xs[i + 1]], [north, south] = [zs[j], zs[j + 1]];
            cells.push({ ...owner, left, right, north, south });
            if (!occupied[i - 1]?.[j])
                walls.push({ a: { x: left, z: north }, b: { x: left, z: south } });
            if (!occupied[i + 1]?.[j])
                walls.push({ a: { x: right, z: north }, b: { x: right, z: south } });
            if (!occupied[i][j - 1])
                walls.push({ a: { x: left, z: north }, b: { x: right, z: north } });
            if (!occupied[i][j + 1])
                walls.push({ a: { x: left, z: south }, b: { x: right, z: south } });
        }
    const arches = rooms.flatMap(r => { const arch = r.role === 'passage' ? passageArch(r, walls) : undefined; return arch ? [arch] : []; });
    return { theme, limit: Math.ceil(Math.max(...xs.map(Math.abs), ...zs.map(Math.abs))) + 1, rooms, cells, walls, arches, finish: 'seals', floor, stone, glow };
}
const firstTowerLayouts = {
    tower: layout('runes', 0x566878, 0x303c50, 0x83e8f4, [
        room('entry', -5, 5, 5, 13), room('hall', -8, 8, -3, 6), passage('z', -3, 3, -7, -2), room('hall', -8, 8, -13, -6),
        passage('x', -12, -7, -1, 3), room('alcove', -17, -11, -7, 3), passage('x', 7, 11, -11, -7), room('alcove', 10, 17, -13, -6),
    ]),
    tower2: layout('obsidian', 0x554d68, 0x322b41, 0xca9af1, [
        room('entry', -5, 5, 6, 13), room('hall', -9, 9, -2, 7), passage('z', -9, -5, -8, -1), passage('z', -2.2, 2.2, -8, -1),
        room('hall', -9, 9, -13, -6), passage('x', 8, 13, -11, -7), room('alcove', 12, 18, -12, -2),
        passage('x', -14, -8, 2, 6), room('alcove', -18, -13, 1, 10),
    ]),
    tower3: layout('ice', 0x68899a, 0x334e69, 0xa5eeff, [
        room('entry', -6, 6, 5, 13), room('hall', -8, 8, -3, 6), passage('z', -2.6, 2.6, -8, -2), room('hall', -8, 8, -13, -6),
        passage('x', -12, -7, -11, -7), room('alcove', -17, -11, -12, -3), passage('x', 7, 12, 0, 4), room('alcove', 11, 18, -2, 7),
    ]),
    tower4: layout('forge', 0x69505a, 0x3b3039, 0xffa76b, [
        room('entry', -6, 6, 4, 13), room('hall', -9, 8, -3, 5), passage('z', -3, 3, -8, -2), room('hall', -8, 8, -13, -6),
        passage('x', 2, 12, -5, -1), room('alcove', 11, 18, -10, -2), passage('x', -11, -8, 1, 5), room('alcove', -17, -10, 2, 10),
    ]),
    tower5: layout('thorns', 0x496859, 0x293e39, 0xc0ec83, [
        room('entry', -6, 6, 6, 13), room('hall', -8, 8, -3, 7), passage('z', -3, 3, -8, -2), room('hall', -8, 8, -13, -6),
        passage('x', 7, 13, -11, -7), room('boss', 12, 23, -12, 0), passage('x', -12, -7, 0, 4), room('alcove', -16, -11, -3, 5),
    ]),
    tower6: layout('tides', 0x427884, 0x253f55, 0x86ebe1, [
        room('entry', -6, 6, 4, 13), room('hall', -8, 9, -2, 5), passage('z', -2.8, 2.8, -8, -1), room('hall', -9, 9, -13, -6),
        passage('x', 8, 12, -1, 3), room('alcove', 11, 19, -4, 7), passage('x', -12, -8, -11, -7), room('alcove', -18, -11, -12, -4),
    ]),
    tower7: layout('archive', 0x666174, 0x3a374e, 0xffcf93, [
        room('entry', -6, 6, 5, 13), room('hall', -8, 8, -2, 6), passage('z', -3.2, 2.6, -8, -1), room('hall', -9, 9, -13, -6),
        passage('x', -12, -8, -10, -6), room('alcove', -18, -11, -13, -3), passage('x', 7, 12, 2, 6), room('alcove', 11, 17, 1, 9),
    ]),
    tower8: layout('engine', 0x425676, 0x2e314e, 0xabc3ff, [
        room('entry', -7, 7, 4, 13), room('hall', -8, 8, -2, 5), passage('z', -2.7, 2.7, -8, -1), room('hall', -8, 8, -13, -6),
        passage('x', 7, 13, -11, -7), room('alcove', 12, 19, -11, -2), passage('x', -11, -7, -1, 3), room('alcove', -18, -10, -5, 4),
    ]),
    tower9: layout('eclipse', 0x665374, 0x3c3048, 0xe9aabb, [
        room('entry', -5, 5, 5, 13), room('hall', -10, 10, -3, 6), passage('z', -2.8, 2.8, -8, -2), room('hall', -9, 9, -14, -6),
        passage('x', -13, -9, -1, 3), room('alcove', -20, -12, -4, 5), passage('x', 8, 13, -11, -7), room('alcove', 12, 20, -13, -5),
    ]),
    tower10: layout('sanctum', 0x5d7388, 0x2a3954, 0xffdf86, [
        room('entry', -5.5, 5.5, 6, 13), room('hall', -9, 9, 0, 7), passage('z', -4.5, 4.5, -3, 1), room('boss', -11.5, 11.5, -18, -2),
        passage('x', 10, 15, -16, -5), room('alcove', 13, 20, -16, -5), passage('x', -14, -10, -14, -9), room('alcove', -20, -13, -16, -8),
    ]),
};
const echoColors = [
    [0x435d78, 0x26314f, 0x9deadf], [0x565573, 0x30304f, 0xd8bbff], [0x436e77, 0x293954, 0xadfff2],
    [0x5c557e, 0x302a4e, 0xdebcff], [0x676088, 0x353756, 0xffbc91], [0x42686b, 0x273c4d, 0xb7ecac],
    [0x625578, 0x3b304f, 0xe9c9ff], [0x4f567b, 0x2f2f55, 0xaec6ff], [0x3e495e, 0x252d44, 0xa4a6cb],
    [0x504d74, 0x2d274c, 0xdbadff],
] as const;
// Reuse the rooms, exact wall edges and prop placements of each paired floor.
const echoLayouts = Object.fromEntries(Object.values(firstTowerLayouts).map((base, index) => {
    const [floor, stone, glow] = echoColors[index];
    return [`echo${index + 1}`, { ...base, finish: 'echo', floor, stone, glow } satisfies TowerLayout];
}));
const starLayouts = Object.fromEntries(Object.values(firstTowerLayouts).map((base, index) => [`star${index + 1}`, { ...base, finish: "echo", floor: 0x4c5268, stone: 0x292c43, glow: index === 9 ? 0xffd485 : 0xc2a8ff } satisfies TowerLayout]));
const layouts: Readonly<Partial<Record<string, TowerLayout>>> = { ...firstTowerLayouts, ...echoLayouts, ...starLayouts };
export const towerLayout = (zone: string): TowerLayout | undefined => Object.hasOwn(layouts, zone) ? layouts[zone] : undefined;
export function towerWalkable(layout: TowerLayout, p: Point, radius = .42): boolean {
    if (!layout.rooms.some(r => contains(r, p)))
        return false;
    return !layout.walls.some(({ a, b }) => {
        const dx = p.x - Math.max(a.x, Math.min(b.x, p.x));
        const dz = p.z - Math.max(a.z, Math.min(b.z, p.z));
        return dx * dx + dz * dz < radius * radius;
    });
}
// Rebuild the same union of floors, walls and arches used by the authored towers.
export function rebuildTowerLayout(base: TowerLayout, rooms: readonly TowerRoom[]): TowerLayout {
    return { ...layout(base.theme, base.floor, base.stone, base.glow, rooms.map(r => ({ ...r }))), finish: base.finish };
}
