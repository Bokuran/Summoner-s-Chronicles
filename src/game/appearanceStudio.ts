import { OUTDOOR_ZONES } from './outdoorEditor.ts';
export const APPEARANCE_DEFAULT = { groundTint: '#ffffff', groundRoughness: 1, groundMetalness: 0, sunTint: '#ffffff', sunScale: 1, fillScale: 1, lampScale: 1, fogScale: 1, skyTint: '#ffffff', exposure: 1, pointEnabled: false, pointColor: '#ffcf91', pointPower: 12, pointX: 0, pointZ: 0, pointHeight: 3, pointRange: 10 };
export type Appearance = typeof APPEARANCE_DEFAULT;
export const APPEARANCE_RANGES = { groundRoughness: [.05, 1], groundMetalness: [0, 1], sunScale: [0, 2], fillScale: [0, 2], lampScale: [0, 2], fogScale: [.3, 3], exposure: [.5, 1.8], pointPower: [0, 40], pointX: [-40, 40], pointZ: [-40, 40], pointHeight: [1, 10], pointRange: [2, 24] } as const;
export const APPEARANCE_COLORS = ['groundTint', 'sunTint', 'skyTint', 'pointColor'] as const;
export const APPEARANCE_KEY = 'card-game-v2.appearance.v1.';
export const APPEARANCE_MAX_BYTES = 4096;
export const supportsAppearance = (zone: string) => zone === 'city' || OUTDOOR_ZONES.some(z => z === zone);
export function decodeAppearance(raw: string, zone: string): Appearance {
    if (!supportsAppearance(zone))
        throw Error('Атмосфера доступна только на наземных локациях.');
    if (new TextEncoder().encode(raw).length > APPEARANCE_MAX_BYTES)
        throw Error('Файл атмосферы слишком большой.');
    const data = JSON.parse(raw);
    if (!data || data.version !== 1 || data.zone !== zone || !data.settings || typeof data.settings !== 'object' || Array.isArray(data.settings))
        throw Error('Неверная версия или локация атмосферы.');
    const s = data.settings;
    const result = { ...APPEARANCE_DEFAULT };
    for (const key of APPEARANCE_COLORS) {
        if (typeof s[key] !== 'string' || !/^#[0-9a-f]{6}$/i.test(s[key]))
            throw Error('Некорректный цвет: ' + key);
        result[key] = s[key].toLowerCase();
    }
    for (const key of Object.keys(APPEARANCE_RANGES) as (keyof typeof APPEARANCE_RANGES)[]) {
        const [min, max] = APPEARANCE_RANGES[key];
        if (typeof s[key] !== 'number' || !Number.isFinite(s[key]) || s[key] < min || s[key] > max)
            throw Error('Некорректное значение: ' + key);
        result[key] = s[key];
    }
    if (typeof s.pointEnabled !== 'boolean')
        throw Error('Некорректный источник света.');
    result.pointEnabled = s.pointEnabled;
    return result;
}
export function encodeAppearance(zone: string, settings: Appearance): string {
    const normalized = decodeAppearance(JSON.stringify({ version: 1, zone, settings }), zone);
    return JSON.stringify({ version: 1, zone, settings: normalized }, null, 2);
}
export function readAppearance(zone: string, storage?: Pick<Storage, 'getItem'>): Appearance {
    try {
        if (!supportsAppearance(zone))
            return { ...APPEARANCE_DEFAULT };
        const raw = (storage ?? globalThis.localStorage).getItem(APPEARANCE_KEY + zone);
        return raw ? decodeAppearance(raw, zone) : { ...APPEARANCE_DEFAULT };
    }
    catch {
        return { ...APPEARANCE_DEFAULT };
    }
}
export function saveAppearance(zone: string, settings: Appearance, storage?: Pick<Storage, 'setItem'>): void {
    const raw = encodeAppearance(zone, settings);
    (storage ?? globalThis.localStorage).setItem(APPEARANCE_KEY + zone, raw);
}
export function sameAppearance(a: Appearance, b: Appearance): boolean {
    return (Object.keys(APPEARANCE_DEFAULT) as (keyof Appearance)[]).every(key => a[key] === b[key]);
}
// Preserve PREVIEW50 surface-specific weather response at default settings.
export function appearanceSurface(baseRoughness: number, baseMetalness: number, wetness: number, wetResponse: number, settings: Appearance) {
    return { roughness: Math.max(.05, baseRoughness * settings.groundRoughness - wetness * wetResponse), metalness: settings.groundMetalness === 0 ? baseMetalness : settings.groundMetalness };
}
// Keep full fog coverage within the existing camera clip distance, preserving near/far ratio.
export function appearanceFog(near: number, far: number, scale: number, cameraFar: number) {
    const effectiveScale = Math.min(scale, cameraFar / far);
    return { near: near * effectiveScale, far: far * effectiveScale };
}
export const APPEARANCE_PRESETS = {
    warm: { groundTint: '#fff1da', sunTint: '#ffce92', sunScale: 1.15, fillScale: .9, skyTint: '#fff0d9', exposure: 1.05 },
    cool: { groundTint: '#dceafa', sunTint: '#c4ddff', sunScale: .8, fillScale: 1.15, skyTint: '#d1e4ff', exposure: .95 },
    mist: { groundTint: '#e5e9e1', sunTint: '#e7ebff', sunScale: .65, fillScale: 1.2, skyTint: '#dce3e4', fogScale: .55, exposure: 1 },
} satisfies Record<string, Partial<Appearance>>;
