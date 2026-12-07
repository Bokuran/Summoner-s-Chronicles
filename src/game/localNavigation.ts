import type { Point } from './world.ts';
const distance = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.z - b.z);
// Sample at a smaller interval than the canonical actor radius. The path is never a teleport.
export function clearSegment(a: Point, b: Point, free: (p: Point) => boolean): boolean {
    if (![a.x, a.z, b.x, b.z].every(Number.isFinite))
        return false;
    const n = Math.max(1, Math.ceil(distance(a, b) / .16));
    if (n > 512)
        return false;
    for (let i = 0; i <= n; i++)
        if (!free({ x: a.x + (b.x - a.x) * i / n, z: a.z + (b.z - a.z) * i / n }))
            return false;
    return true;
}
// Bounded A* in a local square, using the existing collision predicate. Only run when steering stalls.
// This is not Recast or a replacement for the canonical world collision model.
export function localDetour(start: Point, goal: Point, free: (p: Point) => boolean): Point[] {
    if (!free(start) || !free(goal) || !Number.isFinite(distance(start, goal)) || distance(start, goal) > 14)
        return [];
    if (clearSegment(start, goal, free))
        return [goal];
    const step = .65, limit = 22, maxExpanded = 520;
    type Node = {
        x: number;
        z: number;
        p: Point;
        g: number;
        f: number;
        parent?: Node;
    };
    const key = (x: number, z: number) => `${x},${z}`;
    const origin: Node = { x: 0, z: 0, p: start, g: 0, f: distance(start, goal) };
    const open = [origin], best = new Map<string, number>([[key(0, 0), 0]]);
    for (let expanded = 0; expanded < maxExpanded && open.length; expanded++) {
        open.sort((a, b) => b.f - a.f || b.g - a.g);
        const node = open.pop()!;
        if (node.g > (best.get(key(node.x, node.z)) ?? Infinity) + 1e-8)
            continue;
        if (distance(node.p, goal) <= step * 2 && clearSegment(node.p, goal, free)) {
            const route = [goal];
            for (let n: Node | undefined = node; n?.parent; n = n.parent)
                route.unshift(n.p);
            // Greedy line-of-sight pruning with the same collision predicate.
            const result: Point[] = [];
            let current = start;
            for (let i = 0; i < route.length;) {
                let j = route.length - 1;
                while (j > i && !clearSegment(current, route[j], free))
                    j--;
                if (!clearSegment(current, route[j], free))
                    return [];
                result.push(route[j]);
                current = route[j];
                i = j + 1;
            }
            return result;
        }
        for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, 1], [1, -1], [-1, -1]]) {
            const x = node.x + dx, z = node.z + dz;
            if (Math.abs(x) > limit || Math.abs(z) > limit)
                continue;
            const p = { x: start.x + x * step, z: start.z + z * step }, k = key(x, z), g = node.g + step * Math.hypot(dx, dz);
            if (g >= (best.get(k) ?? Infinity) - 1e-8 || !clearSegment(node.p, p, free))
                continue;
            best.set(k, g);
            open.push({ x, z, p, g, f: g + distance(p, goal), parent: node });
        }
    }
    return [];
}
// External navigation is optional and its output is never trusted as a collision authority.
export type CompanionNavigation = {
    findPath?: (start: Point, goal: Point) => Point[];
    steer?: (position: Point, target: Point, velocity: Point, dt: number) => Point;
};
export function safeExternalPath(nav: CompanionNavigation | undefined, start: Point, goal: Point, free: (p: Point) => boolean): Point[] {
    try {
        const route = nav?.findPath?.(start, goal);
        if (!route?.length || route.length > 128 || distance(route[route.length - 1], goal) > .15)
            return [];
        return route.every((p, i) => clearSegment(i ? route[i - 1] : start, p, free)) ? route : [];
    }
    catch {
        return [];
    }
}
export function safeExternalSteer(nav: CompanionNavigation | undefined, start: Point, target: Point, velocity: Point, dt: number): Point | undefined {
    try {
        const v = nav?.steer?.(start, target, velocity, dt);
        if (!v || !Number.isFinite(v.x) || !Number.isFinite(v.z))
            return undefined;
        const speed = Math.hypot(v.x, v.z);
        if (speed < 1e-5 || speed > 10.5 || v.x * (target.x - start.x) + v.z * (target.z - start.z) <= 0)
            return undefined;
        return v;
    }
    catch {
        return undefined;
    }
}
