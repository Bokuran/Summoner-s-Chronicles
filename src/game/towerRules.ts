// Shared rules. Tower-specific completion criteria and storage remain adapters.
export function contiguousClears<T>(floors: readonly T[], completed: (floor: T) => boolean): number {
    let cleared = 0;
    for (const floor of floors) {
        if (!completed(floor))
            break;
        cleared++;
    }
    return cleared;
}
export function floorIndex<T extends string>(floors: readonly T[], zone: string): number {
    return floors.findIndex(floor => floor === zone) + 1;
}
export function canVisitFloor(index: number, released: number, open: boolean, cleared: number): boolean {
    return open && index >= 1 && index <= released && index <= cleared + 1;
}
export function adjacentFloor<T extends string, E extends string>(floors: readonly T[], index: number, outside: E, direction: 'up' | 'down'): T | E | null {
    if (index < 1 || index > floors.length)
        return null;
    return direction === 'down' ? floors[index - 2] ?? outside : floors[index] ?? null;
}
export function clearedDestination<T extends string>(floors: readonly T[], current: string, target: number, cleared: number, open: boolean): T | null {
    if (!open || !Number.isInteger(target) || target < 1 || target > cleared)
        return null;
    const next = floors[target - 1];
    return next && next !== current ? next : null;
}
