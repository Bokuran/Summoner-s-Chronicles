// Shared timings and a pure presence decision, also used by the React adapter.
export const UI_MOTION = Object.freeze({ panel: 240, popup: 200, exit: 180, tooltip: 120, notice: 250, tab: 150, press: 90, shade: 220 });
export type PresencePhase = 'open' | 'closing' | 'hidden';
export function presencePhase(open: boolean, retained: boolean, reduced: boolean): PresencePhase {
    return open ? 'open' : retained && !reduced ? 'closing' : 'hidden';
}

/** An injectable one-shot exit gate: no duplicate reward action or late callback after disposal. */
export function createUiExitGate(schedule: (callback: () => void, delay: number) => number, cancel: (handle: number) => void) {
    let started = false;
    let handle: number | undefined;
    let pending: (() => void) | undefined;
    function flush() {
        if (handle !== undefined) cancel(handle);
        handle = undefined;
        const action = pending;
        pending = undefined;
        action?.();
    }
    return {
        start(reduced: boolean, action: () => void) {
            if (started) return false;
            started = true;
            pending = action;
            if (reduced) flush();
            else handle = schedule(flush, UI_MOTION.exit);
            return true;
        },
        flush,
        dispose() {
            if (handle !== undefined) cancel(handle);
            handle = undefined;
            pending = undefined;
        },
    };
}
