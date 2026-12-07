// Shared geometry for rendering, movement, minimap and native navigation.
export const HARBOR_LIMIT = 32;
export const HARBOR_LAND = { left: -32, right: 20, north: -20, south: 20 } as const;
export const HARBOR_DOCKS = [{ x: -10, z: 25, width: 4.2, length: 10.4 }, { x: 9, z: 25.5, width: 4.8, length: 11.4 }] as const;
export const HARBOR_COTTAGES = [[-26, -11, Math.PI / 2, .88], [-27.5, 3.5, Math.PI / 2, .77], [-27, 16.5, Math.PI / 2, .92]] as const;
export const HARBOR_WEST_TREES = [[-23, -16], [-26, -4], [-25, 8]] as const;
// Preserve the original tree shape seeds after repositioning.
export const HARBOR_WEST_TREE_VARIANTS = [-269, -290, -245] as const;
export const HARBOR_BENCHES = [[-19.5, -8.5, -Math.PI / 2], [-19.5, 5.5, -Math.PI / 2], [-19.5, .5, -Math.PI / 2], [-22.5, 11.5, -Math.PI / 2], [2, -8, -Math.PI / 2], [7, 15, 0], [14, -14, 0]] as const;
export const HARBOR_PLANTERS = [[-23, -9], [-23, 1.5], [-19, 14], [-9, 4.5], [4, 7.5], [13, 13], [-5, -14]] as const;
export function harborWalkable(p: {
    x: number;
    z: number;
}, radius = .42) {
    const l = HARBOR_LAND;
    if (p.x >= l.left + radius && p.x <= l.right - radius && p.z >= l.north + radius && p.z <= l.south - radius)
        return true;
    return HARBOR_DOCKS.some(d => Math.abs(p.x - d.x) <= d.width / 2 - radius && p.z >= l.south - radius && p.z <= d.z + d.length / 2 - radius);
}
export function harborSouthRails() {
    const rails: {
        x: number;
        width: number;
    }[] = [];
    let edge = HARBOR_LAND.left;
    for (const d of HARBOR_DOCKS) {
        const start = d.x - d.width / 2;
        if (start > edge)
            rails.push({ x: (edge + start) / 2, width: start - edge });
        edge = d.x + d.width / 2;
    }
    if (edge < HARBOR_LAND.right)
        rails.push({ x: (edge + HARBOR_LAND.right) / 2, width: HARBOR_LAND.right - edge });
    return rails;
}
