import type { Snapshot } from './save.ts';
import type { Point } from './world.ts';
export type SaveStatus = 'saved' | 'unavailable' | 'invalid' | 'pending';
export const AUTOSAVE_INTERVAL_MS = 1000;
export const AUTOSAVE_MOVEMENT_THRESHOLD = .02;
export function snapshotAt(state: Omit<Snapshot, 'position'>, point: Point): Snapshot {
    const { zone, progress, team, health, cleared, bag, battle, respawns } = state;
    return { zone, position: { ...point }, progress, team, health, cleared, bag, battle, respawns };
}
// One writer per committed state. Failed writes never advance the movement checkpoint.
export function createAutosaveSession(options: {
    snapshot: () => Snapshot;
    replacing: () => boolean;
    write: (snapshot: Snapshot) => boolean;
    status: (status: SaveStatus) => void;
}) {
    let last: Point | null = null;
    let pending = true;
    return (force = false): void => {
        if (options.replacing())
            return;
        const snapshot = options.snapshot();
        const point = snapshot.position;
        if (!force && !pending && last && Math.hypot(point.x - last.x, point.z - last.z) < AUTOSAVE_MOVEMENT_THRESHOLD)
            return;
        let ok = false;
        try {
            ok = options.write(snapshot);
        }
        catch { /* Retry on the next flush, even if the hero has not moved. */ }
        pending = !ok;
        if (ok)
            last = { ...point };
        options.status(ok ? 'saved' : 'unavailable');
    };
}
