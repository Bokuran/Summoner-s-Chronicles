import { decodeCollisionParts, worldCollisionParts, collisionRadiusAt, obstacleContains, obstacleBounds, obstaclesOverlap, type CollisionPart, type CollisionObstacle } from './collisionShapes.ts';
import { isTerrainObject, streetIndex, terrainName, terrainBounds } from './harborTerrain.ts';
import { modelAsset } from './modelCatalog.ts';
import { HARBOR_BENCHES, HARBOR_COTTAGES, HARBOR_DOCKS, HARBOR_PLANTERS, HARBOR_WEST_TREES, HARBOR_WEST_TREE_VARIANTS, HARBOR_LAND, harborWalkable } from './harborLayout.ts';
export const EDITOR_KEY = 'card-game-v2.harbor-layout.v1';
export const EDITOR_KINDS = ['tree', 'bench', 'planter', 'cottage', 'lamp', 'barrel', 'crate', 'bush', 'fence', 'road', 'service', 'model', 'npc', 'street', 'surface', 'rock', 'relief'] as const;
export const SERVICE_IDS = ['guild', 'merchant', 'mentor', 'smith', 'inn'] as const;
export const ADDABLE_KINDS = EDITOR_KINDS.filter(k => k !== 'service' && k !== 'model' && k !== 'npc' && k !== 'street' && k !== 'rock' && k !== 'relief');
export type EditorKind = typeof EDITOR_KINDS[number];
export type EditorObject = {
    id: string;
    kind: EditorKind;
    x: number;
    z: number;
    rotation: number;
    scale: number;
    variant: number;
    assetHash?: string;
    collisionRadius?: number;
    collisionParts?: CollisionPart[];
    widthScale?: number;
    hidden?: boolean;
    brush?: true;
};
export type EditorPoint = {
    x: number;
    z: number;
};
export type EditorObstacle = CollisionObstacle & {
    kind: 'tree' | 'rock' | 'building';
};
export type EditorDocument = {
    version: 1 | 2;
    zone: 'city';
    objects: EditorObject[];
};
export const GARDEN_TREE_POINTS = [[-16, -15], [12, -4], [8, 13], [-4, 13]] as const;
export const EDITOR_NAMES: Record<EditorKind, string> = { tree: 'Дерево', bench: 'Лавочка', planter: 'Клумба', cottage: 'Жилой дом', lamp: 'Фонарь', barrel: 'Бочка', crate: 'Ящик', bush: 'Куст', fence: 'Ограда', road: 'Мощение', service: 'Сюжетный комплекс', model: 'Модель GLB', npc: 'Житель', street: 'Улица', surface: 'Покрытие земли', rock: 'Камень', relief: 'Рельеф' };
export const SERVICE_NAMES: Record<string, string> = { 'service-guild': 'Гильдия · Лира', 'service-merchant': 'Лавка · Терен', 'service-mentor': 'Обсерватория · Арден', 'service-smith': 'Кузница · Эйра', 'service-inn': 'Таверна · Мира' };
export const NPC_NAMES: Record<string, string> = { 'npc-guild': 'Лира', 'npc-merchant': 'Терен', 'npc-mentor': 'Арден', 'npc-smith': 'Эйра', 'npc-inn': 'Мира' };
export const isProtectedEditorObject = (o: EditorObject) => o.kind === 'service' || o.kind === 'npc';
export const serviceRadius = (id: string) => id === 'service-guild' ? 4.5 : 4;
export const editorName = (o: EditorObject) => NPC_NAMES[o.id] ?? SERVICE_NAMES[o.id] ?? (isTerrainObject(o) ? terrainName(o) : o.kind === 'model' ? modelAsset(o.variant)?.name ?? EDITOR_NAMES.model : EDITOR_NAMES[o.kind]);
export const isEditorProp = (o: EditorObject) => !isProtectedEditorObject(o) && !isTerrainObject(o);
export const roadSize = (o: EditorObject) => ({ width: 2 * o.scale * (o.widthScale ?? 1), length: 4 * o.scale });
const make = (id: string, kind: EditorKind, x: number, z: number, rotation = 0, scale = 1, variant = 0): EditorObject => ({ id, kind, x, z, rotation, scale, variant });
export function defaultHarborObjects(): EditorObject[] {
    return [...HARBOR_WEST_TREES.map(([x, z], i) => make(`west-tree-${i}`, 'tree', x, z, 0, 1, HARBOR_WEST_TREE_VARIANTS[i])), ...GARDEN_TREE_POINTS.map(([x, z], i) => make(`garden-tree-${i}`, 'tree', x, z, 0, .78 + i % 2 * .1, 3 * i + 6)), ...HARBOR_BENCHES.map(([x, z, rotation], i) => make(`bench-${i}`, 'bench', x, z, rotation)), ...HARBOR_PLANTERS.map(([x, z], i) => make(`planter-${i}`, 'planter', x, z)), ...HARBOR_COTTAGES.map(([x, z, rotation, scale], i) => make(`cottage-${i}`, 'cottage', x, z, rotation, scale, Math.round(scale * 10)))];
}
export function editorObstacle(o: EditorObject): EditorObstacle {
    if (o.kind === 'model' && o.collisionParts) {
        const parts = worldCollisionParts(o.collisionParts, o);
        return { x: o.x, z: o.z, radius: collisionRadiusAt(parts, o), parts, kind: 'building' };
    }
    const base = ({ tree: 1, rock: 1, bench: .9, planter: .65, cottage: 3, lamp: .42, barrel: .55, crate: .7, bush: .85, fence: 1.3, road: Math.sqrt(5), service: serviceRadius(o.id), npc: 0, street: 0, surface: 0, relief: 0, model: o.collisionRadius ?? modelAsset(o.variant)?.radius ?? 2 })[o.kind];
    // Existing garden-tree collision stays at radius 1 in the base map.
    const radius = o.kind === 'tree' && o.id.startsWith('garden-tree-') ? base * o.scale / (.78 + Number(o.id.slice(12)) % 2 * .1) : base * o.scale;
    return { x: o.x, z: o.z, radius, kind: o.kind === 'cottage' || o.kind === 'service' || o.kind === 'model' ? 'building' : o.kind === 'tree' ? 'tree' : 'rock' };
}
export function encodeEditor(objects: readonly EditorObject[]): string { return JSON.stringify({ version: objects.some(o => o.collisionParts !== undefined) ? 2 : 1, zone: 'city', objects }, null, 2); }
export function decodeEditor(raw: string): EditorObject[] {
    if (raw.length > 200000)
        throw Error('Файл слишком большой.');
    const data: unknown = JSON.parse(raw);
    if (!data || typeof data !== 'object')
        throw Error('Некорректный файл карты.');
    const d = data as Partial<EditorDocument>;
    if ((d.version !== 1 && d.version !== 2) || d.zone !== 'city' || !Array.isArray(d.objects) || d.objects.length > 116)
        throw Error('Неподдерживаемый формат карты (нужно version 1/2, city, до 100 объектов декора, 10 сюжетных объектов и 6 исходных улиц).');
    if (d.version === 2 && !d.objects.some(o => o?.collisionParts !== undefined))
        throw Error('JSON v2 требует составную коллизию.');
    if (d.objects.filter(o => o?.kind !== 'service' && o?.kind !== 'npc' && o?.kind !== 'street').length > 100)
        throw Error('Лимит: 100 объектов декора.');
    const ids = new Set<string>();
    return d.objects.map(o => {
        if (!o || typeof o !== 'object' || typeof o.id !== 'string' || !/^[a-z0-9-]{1,60}$/.test(o.id) || ids.has(o.id) || !EDITOR_KINDS.includes(o.kind) || ![o.x, o.z, o.rotation, o.scale, o.variant].every(Number.isFinite) || Math.abs(o.rotation) > Math.PI * 2 + .001 || o.scale < .35 || o.scale > 2 || Math.abs(o.variant) > 10000 || !Number.isInteger(o.variant))
            throw Error('Некорректные параметры или повторяющийся ID объекта.');
        if (o.kind === 'relief' || o.brush !== undefined)
            throw Error('Рельеф доступен только на природных картах.');
        if (o.kind === 'service' ? (!SERVICE_IDS.some(id => o.id === `service-${id}`) || o.rotation !== 0 || o.scale !== 1 || o.variant < 0) : o.id.startsWith('service-'))
            throw Error('Сюжетный комплекс можно только перемещать.');
        if (o.kind === 'npc' ? (!SERVICE_IDS.some(id => o.id === `npc-${id}`) || o.rotation !== 0 || o.scale !== 1 || o.variant !== 0) : o.id.startsWith('npc-'))
            throw Error('Жителя можно только перемещать.');
        if ((o.kind === 'model' || o.kind === 'service' && o.variant !== 0) && (!modelAsset(o.variant) || o.assetHash !== modelAsset(o.variant)?.sha256))
            throw Error('Модель GLB отсутствует в каталоге проекта. Импортируй её перед загрузкой карты.');
        if (o.collisionRadius !== undefined && (o.kind !== 'model' || !Number.isFinite(o.collisionRadius) || o.collisionRadius < .25 || o.collisionRadius > 5))
            throw Error('Радиус коллизии GLB: от 0.25 до 5.');
        if (o.collisionParts !== undefined && (d.version !== 2 || o.kind !== 'model' || o.collisionRadius !== undefined))
            throw Error('Составная коллизия допустима только для GLB (JSON v2), без старого радиуса.');
        if (o.kind === 'street' ? (streetIndex(o.id) < 0 || o.variant < 0 || o.variant > 2) : o.id.startsWith('street-base-'))
            throw Error('Некорректная исходная улица.');
        if (o.kind === 'surface' && (o.variant < 0 || o.variant > 2))
            throw Error('Неизвестное покрытие.');
        if (o.widthScale !== undefined && (!isTerrainObject(o) || !Number.isFinite(o.widthScale) || o.widthScale < .25 || o.widthScale > 4))
            throw Error('Некорректная ширина покрытия.');
        if (o.id.startsWith('garden-tree-') && !/^garden-tree-[0-3]$/.test(o.id))
            throw Error('Некорректный ID дерева.');
        if (o.id.startsWith('garden-tree-') && o.kind !== 'tree')
            throw Error('Тип исходного дерева нельзя менять.');
        ids.add(o.id);
        const item = make(o.id, o.kind, o.x, o.z, o.rotation, o.scale, o.variant);
        if (o.widthScale !== undefined)
            item.widthScale = o.widthScale;
        if (o.collisionRadius !== undefined)
            item.collisionRadius = o.collisionRadius;
        if (o.collisionParts !== undefined)
            item.collisionParts = decodeCollisionParts(o.collisionParts);
        return o.kind === 'model' || o.kind === 'service' && o.variant !== 0 ? { ...item, assetHash: o.assetHash } : item;
    });
}
export function validateEditor(objects: readonly EditorObject[], fixed: readonly CollisionObstacle[], required: readonly EditorPoint[], start: EditorPoint): string | null {
    let clean: EditorObject[];
    try {
        clean = decodeEditor(encodeEditor(objects));
    }
    catch (e) {
        return e instanceof Error ? e.message : 'Некорректная карта.';
    }
    const obs = [...fixed, ...clean.filter(isEditorProp).map(editorObstacle)];
    for (const o of clean) {
        if (isProtectedEditorObject(o))
            continue;
        if (isTerrainObject(o)) {
            const b = terrainBounds(o);
            if (o.kind === 'street') {
                if (o.x < HARBOR_LAND.left - 8 || o.x > HARBOR_LAND.right + 8 || o.z < HARBOR_LAND.north - 8 || o.z > HARBOR_LAND.south + 8)
                    return 'Улица слишком далеко от города.';
            }
            else if (o.kind === 'road') {
                if (o.x < HARBOR_LAND.left || o.x > HARBOR_LAND.right || o.z < HARBOR_LAND.north || o.z > HARBOR_LAND.south)
                    return 'Центр мощения должен находиться на суше.';
            }
            else if (b.left < HARBOR_LAND.left || b.right > HARBOR_LAND.right || b.north < HARBOR_LAND.north || b.south > HARBOR_LAND.south)
                return 'Покрытие должно находиться на суше.';
            continue;
        }
        const collider = editorObstacle(o), r = collider.radius, bounds = obstacleBounds(collider);
        if (o.x < HARBOR_LAND.left || o.x > HARBOR_LAND.right || o.z < HARBOR_LAND.north || o.z > HARBOR_LAND.south || bounds.left < HARBOR_LAND.left || bounds.right > HARBOR_LAND.right || bounds.north < HARBOR_LAND.north || bounds.south > HARBOR_LAND.south)
            return `${EDITOR_NAMES[o.kind]} (${o.id}): объект должен целиком находиться на суше.`;
        if (o.kind === 'model' && clean.some(other => other.id !== o.id && isEditorProp(other) && (collider.parts || other.collisionParts ? obstaclesOverlap(collider, editorObstacle(other)) : Math.hypot(other.x - o.x, other.z - o.z) < editorObstacle(other).radius + r - .01)))
            return 'Модель GLB пересекается с другим объектом.';
        const original = defaultHarborObjects().find(b => b.id === o.id && b.kind === o.kind);
        if (fixed.some(f => collider.parts ? obstaclesOverlap(collider, f) : Math.hypot(f.x - o.x, f.z - o.z) < f.radius + r - .01 && (!original || Math.hypot(f.x - original.x, f.z - original.z) - editorObstacle(original).radius > Math.hypot(f.x - o.x, f.z - o.z) - r + .001)))
            return `${EDITOR_NAMES[o.kind]} (${o.id}): пересечение с защищённой постройкой.`;
    }
    // Allow existing decorative overlaps; require actual walkable connections to all services.
    const free = (p: EditorPoint) => harborWalkable(p) && !obs.some(o => obstacleContains(p, o, .42));
    const goals = [...required, ...HARBOR_DOCKS.map(d => ({ x: d.x, z: d.z + d.length / 2 - .8 }))];
    if (!free(start) || goals.some(p => !free(p)))
        return 'Объект перекрывает героя, точку входа, жителя, маяк или причал.';
    const step = .25, limit = 32, side = 257, seen = new Uint8Array(side * side), queue = new Int32Array(side * side);
    let head = 0, tail = 0;
    const idx = (p: EditorPoint) => Math.round((p.z + limit) / step) * side + Math.round((p.x + limit) / step);
    const push = (x: number, z: number) => {
        if (x < 0 || z < 0 || x >= side || z >= side)
            return;
        const i = z * side + x;
        if (seen[i] || !free({ x: x * step - limit, z: z * step - limit }))
            return;
        seen[i] = 1;
        queue[tail++] = i;
    };
    const s = idx(start);
    push(s % side, Math.floor(s / side));
    while (head < tail) {
        const i = queue[head++], x = i % side, z = Math.floor(i / side);
        push(x + 1, z);
        push(x - 1, z);
        push(x, z + 1);
        push(x, z - 1);
    }
    if (goals.some(p => !seen[idx(p)]))
        return 'Новая расстановка перекрывает обязательный маршрут. Освободи проход.';
    return null;
}
export function nextEditorId(objects: readonly EditorObject[], kind: EditorKind): string {
    let n = 1;
    while (objects.some(o => o.id === `custom-${kind}-${n}`))
        n++;
    return `custom-${kind}-${n}`;
}
export function updateEditorObject(objects: readonly EditorObject[], id: string, patch: Partial<Pick<EditorObject, 'x' | 'z' | 'rotation' | 'scale' | 'widthScale' | 'variant' | 'collisionRadius' | 'collisionParts'>>): EditorObject[] {
    const original = objects.find(o => o.id === id);
    const linked = original?.kind === 'service' ? `npc-${id.slice(8)}` : '';
    return objects.map(o => o.id === id ? { ...o, ...patch } : original && o.id === linked ? { ...o, x: o.x + (patch.x ?? original.x) - original.x, z: o.z + (patch.z ?? original.z) - original.z } : o);
}
export function replaceServiceModel(objects: readonly EditorObject[], id: string, variant: number): EditorObject[] {
    const asset = modelAsset(variant);
    if (variant !== 0 && !asset)
        throw Error('Модель отсутствует в каталоге.');
    return objects.map(o => {
        if (o.id !== id || o.kind !== 'service')
            return o;
        const { assetHash: _old, ...base } = o;
        return asset ? { ...base, variant, assetHash: asset.sha256 } : { ...base, variant: 0 };
    });
}
