import { decodePrefab, type BuilderPrefab, type BuilderObject } from './advancedWorld.ts';
export const PREFAB_KEY = 'card-game-v2.world-prefabs.v1';
export const PREFS_KEY = 'card-game-v2.world-editor-prefs.v1';
export const MAX_CATALOG_BYTES = 1000000;
export type SceneFolder = {
    id: string;
    name: string;
    hidden: boolean;
    locked: boolean;
    members: string[];
};
export type SceneOrganization = {
    folders: SceneFolder[];
    hidden: string[];
    locked: string[];
};
export const emptyOrganization = (): SceneOrganization => ({ folders: [], hidden: [], locked: [] });
export const organizable = (o: BuilderObject) => o.kind !== 'relief' && o.kind !== 'surface';
const label = (v: unknown): v is string => typeof v === 'string' && !!v.trim() && v.trim().length <= 64;
export function decodeOrganization(v: unknown, objects: readonly BuilderObject[]): SceneOrganization {
    if (!v || typeof v !== 'object')
        throw Error('Некорректная структура сцены.');
    const d = v as SceneOrganization;
    const ids = new Set(objects.filter(organizable).map(o => o.id));
    const list = (value: unknown) => {
        if (!Array.isArray(value) || value.length > 100 || value.some(id => typeof id !== 'string' || !ids.has(id)) || new Set(value).size !== value.length)
            throw Error('Некорректные ссылки на объекты сцены.');
        return [...value] as string[];
    };
    if (!Array.isArray(d.folders) || d.folders.length > 32)
        throw Error('Некорректные папки сцены.');
    const folderIds = new Set<string>(), assigned = new Set<string>();
    const folders = d.folders.map(f => {
        if (!f || typeof f.id !== 'string' || !/^folder-[1-9][0-9]{0,5}$/.test(f.id) || folderIds.has(f.id) || !label(f.name) || typeof f.hidden !== 'boolean' || typeof f.locked !== 'boolean')
            throw Error('Некорректная папка.');
        folderIds.add(f.id);
        const members = list(f.members);
        for (const id of members) {
            if (assigned.has(id))
                throw Error('Объект может входить только в одну папку.');
            assigned.add(id);
        }
        return { id: f.id, name: f.name.trim(), hidden: f.hidden, locked: f.locked, members };
    });
    return { folders, hidden: list(d.hidden), locked: list(d.locked) };
}
export function pruneOrganization(org: SceneOrganization, objects: readonly BuilderObject[]): SceneOrganization {
    const ids = new Set(objects.filter(organizable).map(o => o.id)), keep = (a: string[]) => a.filter(id => ids.has(id));
    return { folders: org.folders.map(f => ({ ...f, members: keep(f.members) })), hidden: keep(org.hidden), locked: keep(org.locked) };
}
export function sceneFlags(org: SceneOrganization, id: string) {
    const f = org.folders.find(f => f.members.includes(id));
    return { hidden: org.hidden.includes(id) || !!f?.hidden, locked: org.locked.includes(id) || !!f?.locked };
}
export const canEditObject = (org: SceneOrganization, id: string) => { const f = sceneFlags(org, id); return !f.hidden && !f.locked; };
export function assignFolder(org: SceneOrganization, folderId: string, ids: readonly string[]): SceneOrganization {
    if (folderId && !org.folders.some(f => f.id === folderId))
        throw Error('Папка не найдена.');
    return { ...org, folders: org.folders.map(f => ({ ...f, members: [...f.members.filter(id => !ids.includes(id)), ...(f.id === folderId ? [...new Set(ids)] : [])] })) };
}
export function addFolder(org: SceneOrganization, name: string): SceneOrganization {
    if (!label(name) || org.folders.length >= 32)
        throw Error('Название папки: 1–64 символа, максимум 32 папки.');
    let n = 1;
    while (org.folders.some(f => f.id === `folder-${n}`))
        n++;
    return { ...org, folders: [...org.folders, { id: `folder-${n}`, name: name.trim(), hidden: false, locked: false, members: [] }] };
}
export type PrefabEntry = {
    id: string;
    category: string;
    prefab: BuilderPrefab;
};
export type PrefabCatalog = {
    version: 1;
    entries: PrefabEntry[];
};
export const emptyCatalog = (): PrefabCatalog => ({ version: 1, entries: [] });
export function decodeCatalog(raw: string): PrefabCatalog {
    if (new TextEncoder().encode(raw).length > MAX_CATALOG_BYTES)
        throw Error('Библиотека слишком большая.');
    const d = JSON.parse(raw);
    if (!d || d.version !== 1 || !Array.isArray(d.entries) || d.entries.length > 64)
        throw Error('Некорректная библиотека префабов.');
    const ids = new Set<string>();
    const entries = d.entries.map((e: PrefabEntry) => {
        if (!e || typeof e.id !== 'string' || !/^prefab-[1-9][0-9]{0,5}$/.test(e.id) || ids.has(e.id) || !label(e.category))
            throw Error('Некорректная запись префаба.');
        ids.add(e.id);
        return { id: e.id, category: e.category.trim(), prefab: decodePrefab(JSON.stringify(e.prefab)) };
    });
    return { version: 1, entries };
}
export function addCatalogEntry(catalog: PrefabCatalog, prefab: BuilderPrefab, category: string): PrefabCatalog {
    let n = 1;
    while (catalog.entries.some(e => e.id === `prefab-${n}`))
        n++;
    return decodeCatalog(JSON.stringify({ version: 1, entries: [...catalog.entries, { id: `prefab-${n}`, category, prefab }] }));
}
export function readCatalog(storage: Pick<Storage, 'getItem'>): PrefabCatalog {
    const raw = storage.getItem(PREFAB_KEY);
    return raw === null ? emptyCatalog() : decodeCatalog(raw);
}
export function saveCatalog(catalog: PrefabCatalog, storage: Pick<Storage, 'setItem'>): PrefabCatalog {
    const clean = decodeCatalog(JSON.stringify(catalog));
    storage.setItem(PREFAB_KEY, JSON.stringify(clean));
    return clean;
}
export type StudioPrefs = {
    version: 1;
    view: 'plan' | 'edit';
    brushSize: number;
    brushStrength: number;
    showThumbnails: boolean;
};
export const DEFAULT_PREFS: StudioPrefs = { version: 1, view: 'plan', brushSize: 4, brushStrength: .1, showThumbnails: true };
export function decodePrefs(raw: string): StudioPrefs {
    const d = JSON.parse(raw);
    if (!d || d.version !== 1 || !['plan', 'edit'].includes(d.view) || !Number.isFinite(d.brushSize) || d.brushSize < 2 || d.brushSize > 8 || !Number.isFinite(d.brushStrength) || d.brushStrength < .025 || d.brushStrength > .25 || typeof d.showThumbnails !== 'boolean')
        throw Error('Некорректные настройки редактора.');
    return { version: 1, view: d.view, brushSize: d.brushSize, brushStrength: d.brushStrength, showThumbnails: d.showThumbnails };
}
export function readPrefs(storage: Pick<Storage, 'getItem'>): StudioPrefs { const raw = storage.getItem(PREFS_KEY); return raw === null ? { ...DEFAULT_PREFS } : decodePrefs(raw); }
export function savePrefs(prefs: StudioPrefs, storage: Pick<Storage, 'setItem'>): StudioPrefs { const clean = decodePrefs(JSON.stringify(prefs)); storage.setItem(PREFS_KEY, JSON.stringify(clean)); return clean; }
// Geometry-changing fields retain their identity in the rebuild key. Only transforms of solid props are incremental.
export function sceneGeometryKey(map: {
    id: string;
    limit: number;
    spawn: unknown;
    portals: unknown;
    appearance: unknown;
    objects: BuilderObject[];
}): string {
    return JSON.stringify([map.id, map.limit, map.spawn, map.portals, map.appearance, map.objects.map(o => {
            if (!organizable(o))
                return o;
            const { x, z, rotation, scale, ...geometry } = o;
            return geometry;
        })]);
}
