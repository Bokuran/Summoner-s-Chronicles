import type { StoragePort } from './save.ts';
export const SETTINGS_KEY = 'card-game-v2.settings-v1';
export type Settings = {
    quality: 'standard' | 'low';
    motion: 'system' | 'reduced';
    showTrackers: boolean;
    showDiagnostics: boolean;
    frameLimit: 'display' | '30';
};
export const DEFAULT_SETTINGS: Settings = { quality: 'standard', motion: 'system', showTrackers: true, showDiagnostics: false, frameLimit: 'display' };
export function normalizeSettings(value: unknown): Settings {
    const s = value && typeof value === 'object' ? value as Partial<Settings> : {};
    return { quality: s.quality === 'low' ? 'low' : 'standard', motion: s.motion === 'reduced' ? 'reduced' : 'system', showTrackers: typeof s.showTrackers === 'boolean' ? s.showTrackers : true, showDiagnostics: s.showDiagnostics === true, frameLimit: s.frameLimit === '30' ? '30' : 'display' };
}
export function loadSettings(storage: StoragePort): Settings {
    try {
        return normalizeSettings(JSON.parse(storage.getItem(SETTINGS_KEY) ?? 'null'));
    }
    catch {
        return { ...DEFAULT_SETTINGS };
    }
}
export function writeSettings(storage: StoragePort, s: Settings): boolean {
    try {
        storage.setItem(SETTINGS_KEY, JSON.stringify(normalizeSettings(s)));
        return true;
    }
    catch {
        return false;
    }
}
export function renderSettings(quality: Settings['quality'], dpr: number) { return { pixelRatio: Math.min(Number.isFinite(dpr) && dpr > 0 ? dpr : 1, quality === 'low' ? 1 : 1.7), shadows: quality === 'standard', antialias: quality === 'standard' }; }
export function reducedMotion(s: Settings, system: boolean) { return s.motion === 'reduced' || system; }
