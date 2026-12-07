export type EditorHistory<T> = {
    past: readonly T[];
    future: readonly T[];
};
export const emptyHistory = <T>(): EditorHistory<T> => ({ past: [], future: [] });
export const HISTORY_LIMIT = 50;
export function recordHistory<T>(history: EditorHistory<T>, before: T, limit = HISTORY_LIMIT): EditorHistory<T> {
    return { past: [...history.past, before].slice(-limit), future: [] };
}
export function stepHistory<T>(history: EditorHistory<T>, current: T, direction: 'undo' | 'redo', limit = HISTORY_LIMIT): {
    history: EditorHistory<T>;
    value: T;
} | null {
    const source = direction === 'undo' ? history.past : history.future;
    if (!source.length)
        return null;
    const value = source[source.length - 1];
    const historyNext = direction === 'undo' ? { past: source.slice(0, -1), future: [...history.future, current].slice(-limit) } : { past: [...history.past, current].slice(-limit), future: source.slice(0, -1) };
    return { history: historyNext, value };
}
export function editorCommand(key: {
    code: string;
    ctrlKey: boolean;
    metaKey: boolean;
    shiftKey: boolean;
    altKey: boolean;
}, typing: boolean): 'close' | 'save' | 'undo' | 'redo' | 'delete' | 'duplicate' | null {
    if (key.code === 'Escape' || key.code === 'F8')
        return 'close';
    if (key.altKey)
        return null;
    if (key.ctrlKey || key.metaKey) {
        if (key.code === 'KeyS')
            return 'save';
        if (typing)
            return null;
        if (key.code === 'KeyZ')
            return key.shiftKey ? 'redo' : 'undo';
        if (key.code === 'KeyY')
            return 'redo';
        if (key.code === 'KeyD')
            return 'duplicate';
    }
    else if (!typing && key.code === 'Delete')
        return 'delete';
    return null;
}
export function editorGridPoint(x: number, z: number, limit: number): {
    x: number;
    z: number;
} | null {
    if (![x, z, limit].every(Number.isFinite) || limit < 2)
        return null;
    const p = { x: Math.round(x * 2) / 2, z: Math.round(z * 2) / 2 };
    return Math.abs(p.x) <= limit - 2 && Math.abs(p.z) <= limit - 2 ? p : null;
}
export function isEditorClick(dx: number, dy: number): boolean {
    return Number.isFinite(dx) && Number.isFinite(dy) && Math.hypot(dx, dy) <= 5;
}
