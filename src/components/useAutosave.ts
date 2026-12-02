import { useLayoutEffect, type MutableRefObject } from 'react';
import { browserWrite, type Snapshot } from '../game/save.ts';
import { AUTOSAVE_INTERVAL_MS, createAutosaveSession, snapshotAt, type SaveStatus } from '../game/autosave.ts';
import type { Point } from '../game/world.ts';

export function useAutosave(state: Omit<Snapshot, 'position'>, position: MutableRefObject<Point>, blocked: boolean, replacingSave: MutableRefObject<boolean>, setStatus: (status: SaveStatus) => void): void {
    const { zone, progress, team, health, cleared, bag, battle, respawns } = state;
    useLayoutEffect(() => {
        if (blocked) return;
        const flush = createAutosaveSession({
            snapshot: () => snapshotAt({ zone, progress, team, health, cleared, bag, battle, respawns }, position.current),
            replacing: () => replacingSave.current,
            write: browserWrite,
            status: setStatus,
        });
        flush(true);
        const timer = window.setInterval(() => flush(), AUTOSAVE_INTERVAL_MS);
        const hide = () => flush(true);
        const visibility = () => { if (document.visibilityState === 'hidden') hide(); };
        window.addEventListener('pagehide', hide);
        document.addEventListener('visibilitychange', visibility);
        return () => {
            window.clearInterval(timer);
            window.removeEventListener('pagehide', hide);
            document.removeEventListener('visibilitychange', visibility);
        };
    }, [zone, progress, team, health, cleared, bag, battle, respawns, blocked, position, replacingSave, setStatus]);
}
