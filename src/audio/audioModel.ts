import { cityNpcs, isCity, isFrontier, type Point, type Zone } from '../game/world.ts';
import { NATURE_ROADS } from '../components/worldDetail.ts';
import { unionRoadCoverage } from '../components/roadSurface.ts';
export const AUDIO_KEY = 'card-game-v2.audio-v1';
export type AudioSettings = {
    enabled: boolean;
    master: number;
    ambient: number;
    effects: number;
    music: number;
};
export const DEFAULT_AUDIO: AudioSettings = { enabled: true, master: .65, ambient: .55, effects: .65, music: .45 };
const clamp = (n: number) => Math.max(0, Math.min(1, n));
export function normalizeAudio(raw: unknown): AudioSettings {
    const s = raw && typeof raw === 'object' ? raw as Partial<AudioSettings> : {};
    const volume = (k: 'master' | 'ambient' | 'effects' | 'music') => typeof s[k] === 'number' && Number.isFinite(s[k]) ? clamp(s[k]!) : DEFAULT_AUDIO[k];
    return { enabled: typeof s.enabled === 'boolean' ? s.enabled : DEFAULT_AUDIO.enabled, master: volume('master'), ambient: volume('ambient'), effects: volume('effects'), music: volume('music') };
}
export function readAudio(storage: Pick<Storage, 'getItem'>): AudioSettings {
    try {
        return normalizeAudio(JSON.parse(storage.getItem(AUDIO_KEY) ?? 'null'));
    }
    catch {
        return { ...DEFAULT_AUDIO };
    }
}
export function writeAudio(storage: Pick<Storage, 'setItem'>, settings: AudioSettings) {
    try {
        storage.setItem(AUDIO_KEY, JSON.stringify(normalizeAudio(settings)));
        return true;
    }
    catch {
        return false;
    }
}
export type Surface = 'grass' | 'dirt' | 'stone';
export type WorldSound = {
    zone: Zone;
    point: Point;
    distance: number;
    hour: number;
    rain: number;
    cloud: number;
    paused: boolean;
};
export function footSurface(zone: Zone, p: Point): Surface { return zone === 'clearing' || zone === 'forest' || isFrontier(zone) ? (unionRoadCoverage(p.x, p.z, NATURE_ROADS[zone]) > .5 ? 'dirt' : 'grass') : 'stone'; }
export function advanceFootstep(remainder: number, distance: number, paused: boolean) {
    if (paused || !Number.isFinite(distance) || distance <= 0)
        return { remainder: 0, step: false };
    const total = Math.max(0, Math.min(1.6, remainder)) + Math.min(distance, .5);
    return { remainder: total >= 1.6 ? total - 1.6 : total, step: total >= 1.6 };
}
export function ambientProfile(s: WorldSound) {
    const city = isCity(s.zone), nature = s.zone === 'clearing' || s.zone === 'forest' || s.zone === 'valley' || isFrontier(s.zone), outside = city || nature;
    const night = s.hour < 5 || s.hour >= 20;
    const rain = outside ? clamp(s.rain) : 0;
    const near = (role: string) => { const n = cityNpcs(s.zone).find(n => n.id === role); return n ? Math.pow(clamp(1 - Math.hypot(s.point.x - n.x, s.point.z - n.z) / 12), 2) : 0; };
    return { wind: outside ? (nature ? .16 : .085) + clamp(s.cloud) * .055 : .035, rain: rain * .22, water: city ? .095 : 0, fire: city ? near('inn') * .13 : 0, forge: city && !night ? near('smith') * .105 : 0, birds: nature && !night ? (1 - rain) * .10 : 0, night: nature && night ? (1 - rain) * .065 : 0, town: 0 };
}
