import { adjacentFloor, clearedDestination, contiguousClears, floorIndex } from './towerRules.ts';
import { ECHO_ZONES, canVisitEcho, echoFloor, echoFloorNames, echoReleasedFloors, isEchoTower, noEchoProgress, type EchoProgress, type EchoZone } from './echoTower.ts';
import { towerLayout, towerWalkable } from './towerLayout.ts';
export type Point = {
    x: number;
    z: number;
};
export type Zone = 'clearing' | 'tower' | 'city' | 'forest' | 'tower2' | 'city2' | 'tower3' | 'tower4' | 'tower5' | 'tower6' | 'tower7' | 'tower8' | 'tower9' | 'tower10' | 'valley' | EchoZone;
export type Obstacle = Point & {
    radius: number;
    kind: 'tree' | 'rock' | 'tower' | 'forge' | 'pillar' | 'building';
};
export const WORLD_LIMIT = 25;
export const TOWER_LIMIT = 13;
export const START: Point = { x: 0, z: 8 };
export const TOWER_GATE: Point = { x: 0, z: -15.8 };
export const TOWER_START: Point = { x: 0, z: 9 };
export const TOWER_EXIT: Point = { x: 0, z: 12 };
export const TOWER2_START: Point = { x: 0, z: 9 };
export const TOWER_ASCENT: Point = { x: 0, z: -11 };
export const TOWER_RETURN: Point = { x: 0, z: -8 };
export const TOWER_ZONES = ['tower', 'tower2', 'tower3', 'tower4', 'tower5', 'tower6', 'tower7', 'tower8', 'tower9', 'tower10'] as const;
export const floorNumber = (zone: Zone) => echoFloor(zone) || floorIndex(TOWER_ZONES, zone);
export const isTower = (zone: Zone) => floorNumber(zone) > 0;
export const floorName = (zone: Zone) => isEchoTower(zone) ? echoFloorNames[echoFloor(zone) - 1] : ['', 'Зал первых рун', 'Обсидиановый зал', 'Зал вечного инея', 'Святилище пламени', 'Терновая обитель', 'Зал приливов', 'Кварцевый лабиринт', 'Грозовая бездна', 'Зал затмения', 'Сердце башни'][floorNumber(zone)];
export const CITY_LIMIT = 19;
export const FOREST_LIMIT = 25;
export const FOREST_GATE: Point = { x: 23, z: 0 };
export const FOREST_EXIT: Point = { x: -23, z: 0 };
export const FOREST_START: Point = { x: -20, z: 0 };
export const FOREST_ENCOUNTERS = [
    { id: 'fern', name: 'Папоротниковый хранитель', x: -5, z: -9, color: '#91dfa1', level: 5 },
    { id: 'moon', name: 'Лунный шакал', x: 13, z: 8, color: '#c8bbff', level: 6 },
] as const;
export const FOREST_OBSTACLES: Obstacle[] = [
    ...[[-20, -7], [-18, 9], [-13, -11], [-12, 6], [-8, -18], [-7, 12], [-3, 18], [3, -19], [6, 14], [11, -17], [16, -12], [20, -5], [21, 13], [-21, 18], [18, 21], [-16, -20], [0, -5], [8, 4]].map(([x, z]) => ({ x, z, radius: 1, kind: 'tree' as const })),
    ...[[-14, 3], [-1, 11], [11, -4], [17, 17]].map(([x, z]) => ({ x, z, radius: 1, kind: 'rock' as const })),
    ...[[4, -10], [10, -10], [4, -16], [10, -16]].map(([x, z]) => ({ x, z, radius: 1.15, kind: 'pillar' as const })),
];
export const CITY_GATE: Point = { x: 0, z: 23 };
export const CITY_EXIT: Point = { x: 0, z: -17 };
export const CITY_START: Point = { x: 0, z: -14 };
export const CITY_FORGE: Point = { x: 7, z: 7 };
export const CITY_ANVIL: Obstacle = { x: 7, z: 9.5, radius: 1.15, kind: 'forge' };
export const NEW_GAME_START: Point = { x: -3, z: -11 };
export const CITY_NPCS = [
    { id: 'guild', name: 'Лира', role: 'Гильдия призывателей', x: -7, z: -3, bx: -11, bz: -3, color: 0x537a9f, dialogue: 'Добро пожаловать в Рассветную гавань. Башни не раскрывают свои тайны просто так. Выбери поручение, а за выполненную работу я выдам награду. Твои прежние достижения тоже учитываются.' },
    { id: 'merchant', name: 'Терен', role: 'Лавка торговца', x: 7, z: -3, bx: 11, bz: -3, color: 0xb38a5b, dialogue: 'Добро пожаловать! Покупай материалы для кузницы и зелья для путешествий. Лишние обычные материалы я тоже принимаю.' },
    { id: 'mentor', name: 'Арден', role: 'Наставник призывателей', x: -5, z: -11, bx: -9, bz: -11, color: 0x788aaf, dialogue: 'Я Арден. Когда появились башни, мир изменился. Твой первый призыв уже рядом. Начни с поляны за северными воротами: там ты научишься понимать зверей.' },
    { id: 'smith', name: 'Эйра', role: 'Кузница Эйры', ...CITY_FORGE, bx: 11, bz: 7, color: 0xb27451, dialogue: 'Добро пожаловать в мою кузницу!' },
    { id: 'inn', name: 'Мира', role: 'Таверна «Тёплый очаг»', x: 0, z: 8, bx: 0, bz: 12, color: 0xa86c55, dialogue: 'Даже самым сильным зверям нужен отдых. Здесь можно восстановить здоровье всей коллекции. А из двух лунных трав я помогу приготовить лечебное зелье для путешествия.' },
] as const;
export const CITY2_NPCS = [
    { id: 'guild', name: 'Рен', role: 'Гильдия исследователей', x: 7, z: -3, bx: 11, bz: -3, color: 0x6979a8, dialogue: 'Добро пожаловать в Лунный берег! Мы изучаем древние руины. Схема Эйры и записи Ардена указали на восточный проход. Разведай Кристальную долину и найди древнюю печать. Ранг призывателя един для обеих гильдий.' },
    { id: 'merchant', name: 'Селена', role: 'Лавка путешественника', x: -7, z: -3, bx: -11, bz: -3, color: 0x70a88f, dialogue: 'Пополняй запасы перед дорогой. Для вылазок в Кристальную долину держу тростник и синюю руду.' },
    { id: 'inn', name: 'Нора', role: 'Таверна «Лунный свет»', x: 0, z: 8, bx: 0, bz: 12, color: 0x826b9b, dialogue: 'Отдохни после лесной дороги. Здесь можно вылечить зверей и приготовить зелья.' },
] as const;
export type CityNpc = typeof CITY_NPCS[number] | typeof CITY2_NPCS[number];
export const isCity = (zone: Zone) => zone === 'city' || zone === 'city2';
export const cityNpcs = (zone: Zone): readonly CityNpc[] => zone === 'city2' ? CITY2_NPCS : zone === 'city' ? CITY_NPCS : [];
export const FOREST_CITY_GATE: Point = { x: 23, z: 0 };
export const FOREST_CITY_RETURN: Point = { x: 20, z: 0 };
export const CITY2_START: Point = { ...CITY_START };
export const CITY2_VALLEY_GATE: Point = { x: 17, z: 4 };
export const CITY2_VALLEY_RETURN: Point = { x: 14, z: 4 };
export const VALLEY_EXIT: Point = { x: -23, z: 0 };
export const VALLEY_START: Point = { x: -19.5, z: 0 };
export const ECHO_GATE: Point = { x: 20, z: -16 };
export const ECHO_TOWER_CENTER: Point = { x: ECHO_GATE.x, z: ECHO_GATE.z - 4.2 };
export const ECHO_RETURN: Point = { x: 17, z: -15 };
export const atEchoGate = (position: Point, zone: Zone) => zone === 'valley' && Math.hypot(position.x - ECHO_GATE.x, position.z - ECHO_GATE.z) < 2.5;
export const VALLEY_ENCOUNTERS = [
    { id: 'veilram', name: 'Ростковый баран', x: -7, z: 7, color: '#b9df94', level: 12 },
    { id: 'glintnewt', name: 'Стеклянный тритон', x: -12, z: -7, color: '#9ceee4', level: 14 },
    { id: 'chimeowl', name: 'Эховый сыч', x: 5, z: -11, color: '#d5b6ff', level: 16 },
    { id: 'faultmole', name: 'Ониксовый крот', x: 12, z: 8, color: '#a6b3eb', level: 17 },
] as const;
export const VALLEY_OBSTACLES: Obstacle[] = [
    { ...ECHO_TOWER_CENTER, radius: 3.2, kind: 'tower' },
    ...[[-20, -7], [-17, 7], [-10, 13], [-8, -12], [-1, 8], [3, -16], [11, -9], [18, 5], [20, -9], [17, 13], [22, 1], [-14, 15], [-21, -16]].map(([x, z]) => ({ x, z, radius: 1.30, kind: 'rock' as const })),
    ...[[13, -17], [15, -19], [23, -13], [-1, -14], [8, -18]].map(([x, z]) => ({ x, z, radius: .9, kind: 'pillar' as const })),
];
export const CITY2_OBSTACLES: Obstacle[] = CITY2_NPCS.map(n => ({ x: n.bx, z: n.bz, radius: 3.2, kind: 'building' }));
export const CITY_OBSTACLES: Obstacle[] = [...CITY_NPCS.map(n => ({ x: n.bx, z: n.bz, radius: 3.2, kind: 'building' as const })), CITY_ANVIL];
export function nearestCityNpc(p: Point, zone: Zone = 'city'): CityNpc | null { return cityNpcs(zone).find(n => Math.hypot(p.x - n.x, p.z - n.z) < 2.5) ?? null; }
export function gateFor(p: Point, zone: Zone): Zone | null {
    const near = (g: Point) => Math.hypot(p.x - g.x, p.z - g.z) < 2.5;
    const tower = towerDefinition(zone);
    if (tower) {
        const n = floorNumber(zone);
        return near(TOWER_EXIT) ? adjacentFloor(tower.floors, n, tower.outside, 'down') : near(TOWER_ASCENT) ? adjacentFloor(tower.floors, n, tower.outside, 'up') : null;
    }
    if (zone === 'city')
        return near(CITY_EXIT) ? 'clearing' : null;
    if (zone === 'city2')
        return near(CITY_EXIT) ? 'forest' : near(CITY2_VALLEY_GATE) ? 'valley' : null;
    if (zone === 'valley')
        return near(VALLEY_EXIT) ? 'city2' : atEchoGate(p, zone) ? 'echo1' : null;
    if (zone === 'forest')
        return near(FOREST_EXIT) ? 'clearing' : near(FOREST_CITY_GATE) ? 'city2' : null;
    return near(TOWER_GATE) ? 'tower' : near(CITY_GATE) ? 'city' : near(FOREST_GATE) ? 'forest' : null;
}
export function travelDestination(p: Point, zone: Zone, unlocked: boolean, secondUnlocked = false, thirdUnlocked = false, fourthUnlocked = false, fifthUnlocked = false, sixthUnlocked = false, seventhUnlocked = false, eighthUnlocked = false, ninthUnlocked = false, tenthUnlocked = false, echo: EchoProgress = noEchoProgress): {
    zone: Zone;
    position: Point;
} | null {
    const next = gateFor(p, zone);
    if (!next)
        return null;
    const destinationTower = towerDefinition(next), sourceTower = towerDefinition(zone);
    if (destinationTower) {
        const n = floorNumber(next), prev = floorNumber(zone);
        const permitted = destinationTower.id === 'echo' ? canVisitEcho(next, echo) : n <= prev || [false, unlocked, secondUnlocked, thirdUnlocked, fourthUnlocked, fifthUnlocked, sixthUnlocked, seventhUnlocked, eighthUnlocked, ninthUnlocked, tenthUnlocked][n];
        if (!permitted)
            return null;
        return { zone: next, position: { ...(n > prev ? (destinationTower.id === 'first' && prev === 0 ? TOWER_START : TOWER2_START) : TOWER_RETURN) } };
    }
    if (sourceTower && next === sourceTower.outside)
        return { zone: next, position: { ...sourceTower.exit } };
    if (next === 'valley')
        return { zone: next, position: { ...VALLEY_START } };
    if (zone === 'valley')
        return { zone: next, position: { ...CITY2_VALLEY_RETURN } };
    const spawn = next === 'city2' ? CITY2_START : next === 'city' ? CITY_START : next === 'forest' ? (zone === 'city2' ? FOREST_CITY_RETURN : FOREST_START) : zone === 'city' ? { x: 0, z: 21 } : zone === 'forest' ? { x: 20, z: 0 } : TOWER_GATE;
    return { zone: next, position: { ...spawn } };
}
export const INTERACT_RANGE = 2.8;
export const ENCOUNTERS = [
    { id: 'moss', name: 'Моховой лис', x: -7, z: -3, color: '#b8e4a5', level: 1 },
    { id: 'ember', name: 'Пепельный волк', x: 9, z: -9, color: '#f5a46f', level: 2 },
] as const;
export const TOWER_ENCOUNTERS = [
    { id: 'wisp', name: 'Рунный дух', x: -5, z: 1, color: '#b9b1ff', level: 3 },
    { id: 'sentinel', name: 'Кристальный дозорный', x: 3, z: -8, color: '#79e2ec', level: 4 },
] as const;
export const TOWER2_ENCOUNTERS = [
    { id: 'obsidian', name: 'Обсидиановый страж', x: -5, z: 1, color: '#f1a177', level: 7 },
    { id: 'storm', name: 'Буревой василиск', x: 4, z: -7, color: '#e6cbff', level: 8 },
] as const;
export const TOWER3_ENCOUNTERS = [
    { id: 'frost', name: 'Ледяная рысь', x: -5, z: 1, color: '#a5e8ff', level: 9 },
    { id: 'glacier', name: 'Снежный грифон', x: 4, z: -7, color: '#d7f0ff', level: 10 },
] as const;
export const TOWER4_ENCOUNTERS = [
    { id: 'cinder', name: 'Лавовая саламандра', x: -5, z: 1, color: '#ffb16b', level: 11 },
    { id: 'basalt', name: 'Базальтовый дракон', x: 4, z: -7, color: '#e3a58a', level: 12 },
] as const;
export const TOWER5_ENCOUNTERS = [
    { id: 'thorn', name: 'Терновый олень', x: -5, z: 1, color: '#a0c86c', level: 13 },
    { id: 'ray', name: 'Громовая манта', x: 4, z: -7, color: '#f7db83', level: 14 },
] as const;
export const TOWER6_ENCOUNTERS = [
    { id: 'tide', name: 'Приливная черепаха', x: -5, z: 1, color: '#65d9df', level: 15 },
    { id: 'phoenix', name: 'Пепельный феникс', x: 4, z: -7, color: '#ffad75', level: 16 },
] as const;
export const TOWER7_ENCOUNTERS = [{ id: 'quartz', name: 'Кварцевый носорог', x: -5, z: 1, color: '#e6c6a9', level: 17 }, { id: 'harpy', name: 'Штормовая гарпия', x: 4, z: -7, color: '#b3d9ee', level: 18 }] as const;
export const TOWER8_ENCOUNTERS = [{ id: 'scarab', name: 'Грозовой скарабей', x: -5, z: 1, color: '#ecd775', level: 19 }, { id: 'leviathan', name: 'Глубинный левиафан', x: 4, z: -7, color: '#73c6df', level: 20 }] as const;
export const TOWER9_ENCOUNTERS = [{ id: 'eclipse', name: 'Сумеречный сфинкс', x: -5, z: 1, color: '#d6b7ef', level: 21 }, { id: 'iron', name: 'Железный минотавр', x: 4, z: -7, color: '#e6bc8a', level: 22 }] as const;
export const TOWER10_ENCOUNTERS = [{ id: 'aether', name: 'Аэрион, хранитель печатей', x: 0, z: -5, color: '#f7d991', level: 24 }] as const;
const firstTowerEncounters = [TOWER_ENCOUNTERS, TOWER2_ENCOUNTERS, TOWER3_ENCOUNTERS, TOWER4_ENCOUNTERS, TOWER5_ENCOUNTERS, TOWER6_ENCOUNTERS, TOWER7_ENCOUNTERS, TOWER8_ENCOUNTERS, TOWER9_ENCOUNTERS, TOWER10_ENCOUNTERS] as const;
export const secondFloorUnlocked = (d: readonly string[]) => clearedTowerFloors(d) >= 1;
export const thirdFloorUnlocked = (d: readonly string[]) => clearedTowerFloors(d) >= 2;
export const fourthFloorUnlocked = (d: readonly string[]) => clearedTowerFloors(d) >= 3;
export const fifthFloorUnlocked = (d: readonly string[]) => clearedTowerFloors(d) >= 4;
export const sixthFloorUnlocked = (d: readonly string[]) => clearedTowerFloors(d) >= 5;
export const seventhFloorUnlocked = (d: readonly string[]) => clearedTowerFloors(d) >= 6;
export const eighthFloorUnlocked = (d: readonly string[]) => clearedTowerFloors(d) >= 7;
export const ninthFloorUnlocked = (d: readonly string[]) => clearedTowerFloors(d) >= 8;
export const tenthFloorUnlocked = (d: readonly string[]) => clearedTowerFloors(d) >= 9;
export const towerCompleted = (d: readonly string[]) => clearedTowerFloors(d) === TOWER_ZONES.length;
export const EXTRA_ENCOUNTERS = [
    { id: 'spark', name: 'Грозовой хорёк', x: -16, z: 4, color: '#f9df76', level: 3 },
    { id: 'stone', name: 'Каменный барс', x: 16, z: -9, color: '#d7aa83', level: 4 },
    { id: 'gale', name: 'Ветряной лис', x: 12, z: 13, color: '#c4eaf5', level: 4 },
] as const;
type EncounterSpecies = typeof VALLEY_ENCOUNTERS[number] | typeof ENCOUNTERS[number] | typeof TOWER_ENCOUNTERS[number] | typeof EXTRA_ENCOUNTERS[number] | typeof FOREST_ENCOUNTERS[number] | typeof TOWER2_ENCOUNTERS[number] | typeof TOWER3_ENCOUNTERS[number] | typeof TOWER4_ENCOUNTERS[number] | typeof TOWER5_ENCOUNTERS[number] | typeof TOWER6_ENCOUNTERS[number] | typeof TOWER7_ENCOUNTERS[number] | typeof TOWER8_ENCOUNTERS[number] | typeof TOWER9_ENCOUNTERS[number] | typeof TOWER10_ENCOUNTERS[number];
export type Encounter = Omit<EncounterSpecies, 'x' | 'z'> & Point;
export const OBSTACLES: Obstacle[] = [
    { x: 0, z: -20, radius: 3.2, kind: 'tower' },
    ...[[-15, -15], [-19, -8], [-14, 1], [-19, 8], [-12, 14], [-20, 18], [-7, 21], [12, 17], [19, 12], [15, 5], [20, -2], [17, -16], [11, -20], [-11, -20], [-5, -12], [5, -15], [-22, -19], [22, 19]].map(([x, z]) => ({ x, z, radius: 1.0, kind: 'tree' as const })),
    ...[[-10, 7], [7, 10], [-13, -7], [13, -4], [5, -5], [-5, 15]].map(([x, z]) => ({ x, z, radius: 0.9, kind: 'rock' as const })),
];
export const TOWER_OBSTACLES: Obstacle[] = [[-7, 6], [7, 6], [-7, -4], [7, -4], [-5, -10], [5, -10]].map(([x, z]) => ({ x, z, radius: 1, kind: 'pillar' }));
export const TOWER2_OBSTACLES: Obstacle[] = [[-7, 6], [7, 6], [-8, -5], [8, -5], [-3, -3], [3, 4]].map(([x, z]) => ({ x, z, radius: 1, kind: 'pillar' }));
export const TOWER3_OBSTACLES: Obstacle[] = [[-8, 6], [8, 6], [-8, -5], [8, -5], [-3, -4], [3, 4]].map(([x, z]) => ({ x, z, radius: 1, kind: 'pillar' }));
export const TOWER4_OBSTACLES: Obstacle[] = [[-7, 7], [7, 7], [-8, -4], [8, -4], [-3, -5], [3, 2]].map(([x, z]) => ({ x, z, radius: 1, kind: 'pillar' }));
export const TOWER5_OBSTACLES: Obstacle[] = [[-8, 7], [8, 7], [-8, -5], [8, -5], [-3, -4], [3, 3]].map(([x, z]) => ({ x, z, radius: 1, kind: 'pillar' }));
export const TOWER6_OBSTACLES: Obstacle[] = [[-7, 5], [7, 5], [-8, -6], [8, -4], [-3, -5], [3, 2]].map(([x, z]) => ({ x, z, radius: 1, kind: 'pillar' }));
export const TOWER7_OBSTACLES: Obstacle[] = [[-8, 6], [8, 6], [-8, -5], [8, -5], [-3, -4], [3, 4]].map(([x, z]) => ({ x, z, radius: 1, kind: 'pillar' }));
export const TOWER8_OBSTACLES: Obstacle[] = [[-7, 6], [7, 6], [-8, -6], [8, -3], [-3, -5], [3, 3]].map(([x, z]) => ({ x, z, radius: 1, kind: 'pillar' }));
export const TOWER9_OBSTACLES: Obstacle[] = [[-8, 6], [8, 6], [-8, -5], [8, -5], [-3, -4], [3, 4]].map(([x, z]) => ({ x, z, radius: 1, kind: 'pillar' }));
export const TOWER10_OBSTACLES: Obstacle[] = [[-8, 7], [8, 7], [-9, -5], [9, -5], [-5, -10], [5, -10]].map(([x, z]) => ({ x, z, radius: 1, kind: 'pillar' }));
const [veilram, glintnewt, chimeowl, faultmole] = VALLEY_ENCOUNTERS;
const at = (beast: Encounter, x: number, z: number): Encounter => ({ ...beast, x, z });
const ECHO_ENCOUNTERS: Record<EchoZone, readonly Encounter[]> = {
    echo1: [at(veilram, 5, 1), at(glintnewt, 4, -7)],
    echo2: [at(faultmole, 5, 1), at(glintnewt, 4, -7)],
    echo3: [at(chimeowl, 4, -7), at(glintnewt, 5, 1)],
    echo4: [at(faultmole, 5, 0), at(chimeowl, 4, -7)],
    echo5: [at(veilram, 5, 1), at(chimeowl, 4, -7)],
    echo6: [at(glintnewt, 5, 1), at(veilram, 4, -7)],
    echo7: [at(chimeowl, 5, 1), at(faultmole, 4, -7)],
    echo8: [at(faultmole, 5, 1), at(glintnewt, 4, -7)],
    echo9: [at(chimeowl, 5, 1), at(faultmole, 4, -7)],
    echo10: [],
};
export const encountersFor = (zone: Zone): readonly Encounter[] => isEchoTower(zone) ? ECHO_ENCOUNTERS[zone] : isTower(zone) ? firstTowerEncounters[floorNumber(zone) - 1] : isCity(zone) ? [] : zone === 'valley' ? VALLEY_ENCOUNTERS : zone === 'forest' ? FOREST_ENCOUNTERS : [...ENCOUNTERS, ...EXTRA_ENCOUNTERS];
export const limitFor = (zone: Zone) => zone === 'forest' ? FOREST_LIMIT : isCity(zone) ? CITY_LIMIT : isTower(zone) ? towerLayout(zone)?.limit ?? TOWER_LIMIT : WORLD_LIMIT;
export const obstaclesFor = (zone: Zone): readonly Obstacle[] => isEchoTower(zone) ? obstaclesFor(TOWER_ZONES[echoFloor(zone) - 1]) : zone === 'valley' ? VALLEY_OBSTACLES : zone === 'forest' ? FOREST_OBSTACLES : zone === 'city2' ? CITY2_OBSTACLES : zone === 'city' ? CITY_OBSTACLES : zone === 'tower10' ? TOWER10_OBSTACLES : zone === 'tower9' ? TOWER9_OBSTACLES : zone === 'tower8' ? TOWER8_OBSTACLES : zone === 'tower7' ? TOWER7_OBSTACLES : zone === 'tower6' ? TOWER6_OBSTACLES : zone === 'tower5' ? TOWER5_OBSTACLES : zone === 'tower4' ? TOWER4_OBSTACLES : zone === 'tower3' ? TOWER3_OBSTACLES : zone === 'tower2' ? TOWER2_OBSTACLES : zone === 'tower' ? TOWER_OBSTACLES : OBSTACLES;
export const atGate = (pos: Point, zone: Zone) => gateFor(pos, zone) !== null;
;
export const towerUnlocked = (defeated: readonly string[], crafted: readonly string[]) => ENCOUNTERS.every(e => defeated.includes(e.id)) && crafted.length >= 1;
export function freePoint(p: Point, zone: Zone, radius = .42) {
    const limit = limitFor(zone), layout = towerLayout(zone);
    return Math.abs(p.x) <= limit && Math.abs(p.z) <= limit && (!layout || towerWalkable(layout, p, radius)) &&
        !obstaclesFor(zone).some(o => Math.hypot(p.x - o.x, p.z - o.z) < o.radius + radius);
}
export function movePlayer(pos: Point, dx: number, dz: number, dt: number, speed = 5, zone: Zone = 'clearing'): Point {
    const len = Math.hypot(dx, dz);
    if (!len || dt <= 0)
        return pos;
    const step = Math.min(dt, .05) * speed / Math.max(1, len);
    const limit = limitFor(zone), clamp = (n: number) => Math.max(-limit, Math.min(limit, n));
    const blocked = (x: number, z: number) => !freePoint({ x, z }, zone);
    let x = clamp(pos.x + dx * step), z = pos.z;
    if (blocked(x, z))
        x = pos.x;
    z = clamp(pos.z + dz * step);
    if (blocked(x, z))
        z = pos.z;
    return { x, z };
}
export function nearestEncounter(pos: Point, defeated: readonly string[], zone: Zone = 'clearing'): Encounter | null {
    let nearest: Encounter | null = null, distance = INTERACT_RANGE;
    for (const e of encountersFor(zone)) {
        const d = Math.hypot(pos.x - e.x, pos.z - e.z);
        if (!defeated.includes(e.id) && d <= distance) {
            nearest = e;
            distance = d;
        }
    }
    return nearest;
}
// The companion trails actual movement, not the camera or a fixed world side.
export const DEFAULT_COMPANION_HEADING: Readonly<Point> = { x: 1, z: 0 };
export const COMPANION_BASE_DISTANCE = 2.25;
export function companionHeading(previous: Point, from: Point, to: Point): Point {
    const x = to.x - from.x, z = to.z - from.z, d = Math.hypot(x, z);
    return d > 1e-4 ? { x: x / d, z: z / d } : previous;
}
export function companionDistance(spriteWidth: number): number {
    return COMPANION_BASE_DISTANCE + Math.max(0, Math.min(2.5, (Number.isFinite(spriteWidth) ? spriteWidth : 2) - 2)) * .5;
}
export function companionTarget(hero: Point, zone: Zone, heading: Point = DEFAULT_COMPANION_HEADING, distance = COMPANION_BASE_DISTANCE): Point {
    const length = Math.hypot(heading.x, heading.z), hx = length ? heading.x / length : 1, hz = length ? heading.z / length : 0;
    // A modest side offset on vertical routes prevents the billboard from hiding the hero.
    const angle = Math.atan2(-hz, -hx) + .65 * hz;
    // Prefer the trailing sector, then a shorter trailing slot, then the sides near walls.
    for (const scale of [1, .8, .65])
        for (const turn of [0, Math.PI / 8, -Math.PI / 8, Math.PI / 4, -Math.PI / 4]) {
            const p = { x: hero.x + Math.cos(angle + turn) * distance * scale, z: hero.z + Math.sin(angle + turn) * distance * scale };
            if (freePoint(p, zone))
                return p;
        }
    for (const scale of [1, .8, .65, .45])
        for (const turn of [Math.PI / 2, -Math.PI / 2, 3 * Math.PI / 4, -3 * Math.PI / 4, Math.PI]) {
            const p = { x: hero.x + Math.cos(angle + turn) * distance * scale, z: hero.z + Math.sin(angle + turn) * distance * scale };
            if (freePoint(p, zone))
                return p;
        }
    const layout = towerLayout(zone);
    if (layout && !freePoint(hero, zone)) {
        // A position saved in the old square may now lie between rooms. Recover an escort onto the nearest room floor.
        let target = { ...TOWER2_START }, best = Math.hypot(hero.x - target.x, hero.z - target.z);
        for (const room of layout.rooms) {
            const point = { x: Math.max(room.left + .45, Math.min(room.right - .45, hero.x)), z: Math.max(room.north + .45, Math.min(room.south - .45, hero.z)) };
            const gap = Math.hypot(point.x - hero.x, point.z - hero.z);
            if (gap < best && freePoint(point, zone)) {
                target = point;
                best = gap;
            }
        }
        return target;
    }
    return { ...hero };
}
export function followCompanion(p: Point, hero: Point, dt: number, zone: Zone, heading: Point = DEFAULT_COMPANION_HEADING, distance = COMPANION_BASE_DISTANCE): Point {
    const target = companionTarget(hero, zone, heading, distance), dx = target.x - p.x, dz = target.z - p.z, d = Math.hypot(dx, dz);
    if (dt <= 0)
        return p;
    if (!freePoint(p, zone) || d > Math.max(8, distance * 3))
        return target;
    if (d < .10)
        return p;
    const speed = Math.min(13, Math.max(3, d * 5)), stepTime = Math.min(dt, d / speed);
    const rx = p.x - hero.x, rz = p.z - hero.z, r = Math.hypot(rx, rz), safe = Math.min(distance * .65, Math.hypot(target.x - hero.x, target.z - hero.z) * .8);
    // On reversal, steer around the hero rather than cutting straight across the sprite.
    const closest = Math.max(0, Math.min(1, -(rx * dx + rz * dz) / (d * d)));
    const crosses = Math.hypot(rx + closest * dx, rz + closest * dz) < safe;
    let angle = Math.atan2(dz, dx);
    if (crosses) {
        const tx = target.x - hero.x, tz = target.z - hero.z, cross = rx * tz - rz * tx;
        const side = cross < -.0001 ? -1 : 1;
        const radial = r > 1e-4 ? Math.atan2(rz, rx) : Math.atan2(-dz, -dx);
        angle = radial + side * (r < safe ? Math.PI / 4 : Math.PI / 2);
    }
    for (const turn of [0, Math.PI / 6, -Math.PI / 6, Math.PI / 3, -Math.PI / 3]) {
        const next = movePlayer(p, Math.cos(angle + turn), Math.sin(angle + turn), stepTime, speed, zone);
        if (Math.hypot(next.x - p.x, next.z - p.z) < .0001)
            continue;
        if (Math.hypot(next.x - hero.x, next.z - hero.z) + .015 < Math.min(r, safe))
            continue;
        // When collision sliding makes no progress, try another steering direction.
        if (!crosses && Math.hypot(next.x - target.x, next.z - target.z) >= d - .0001)
            continue;
        return next;
    }
    // Retain the validated recovery for a blocked companion; never walk through a wall.
    return d > .6 ? target : p;
}
// Visual following has its own velocity. The previous steering function remains the
// collision-aware intent solver; its emergency jumps are never applied to an ordinary turn.
export type CompanionMotion = {
    point: Point;
    velocity: Point;
    blockedSeconds: number;
};
export function smoothCompanionStep(state: CompanionMotion, hero: Point, dt: number, zone: Zone, heading: Point = DEFAULT_COMPANION_HEADING, distance = COMPANION_BASE_DISTANCE): CompanionMotion {
    if (!Number.isFinite(dt) || dt <= 0)
        return state;
    dt = Math.min(.05, dt);
    const p = state.point, target = companionTarget(hero, zone, heading, distance);
    const gap = Math.hypot(target.x - p.x, target.z - p.z), separation = Math.hypot(hero.x - p.x, hero.z - p.z);
    // Recovery is only for an invalid point or sustained major separation, not for changing direction.
    if (!freePoint(p, zone) || (separation > 12 && state.blockedSeconds > 1.2))
        return { point: target, velocity: { x: 0, z: 0 }, blockedSeconds: 0 };
    const intent = followCompanion(p, hero, dt, zone, heading, distance);
    const dx = intent.x - p.x, dz = intent.z - p.z, step = Math.hypot(dx, dz);
    const speed = Math.min(10.5, gap * 4.5, step / dt), scale = step > 1e-6 ? speed / step : 0;
    const vx = dx * scale, vz = dz * scale;
    const alpha = 1 - Math.exp(-dt / 0.18);
    let velocity = { x: state.velocity.x + (vx - state.velocity.x) * alpha, z: state.velocity.z + (vz - state.velocity.z) * alpha };
    const radial = Math.min(distance * .65, Math.hypot(target.x - hero.x, target.z - hero.z) * .8);
    const valid = (q: Point) => freePoint(q, zone) && Math.hypot(q.x - hero.x, q.z - hero.z) + .015 >= Math.min(separation, radial);
    // movePlayer normalizes its input. Unit vectors preserve the requested speed even below 1.
    const stepWith = (v: Point) => { const n = Math.hypot(v.x, v.z); return n > 1e-6 ? movePlayer(p, v.x / n, v.z / n, dt, n, zone) : p; };
    let point = stepWith(velocity);
    if (!valid(point) || gap < .08) {
        point = p;
        velocity = { x: 0, z: 0 };
    }
    if (gap >= .08 && Math.hypot(point.x - p.x, point.z - p.z) < .0001) {
        // Try a bounded collision-slide along the current desired direction rather than teleporting.
        for (const turn of [0, Math.PI / 4, -Math.PI / 4, Math.PI / 2, -Math.PI / 2]) {
            const a = Math.atan2(vz, vx) + turn, n = Math.min(speed, 3.5), v = { x: Math.cos(a) * n, z: Math.sin(a) * n };
            const q = stepWith(v);
            if (valid(q) && Math.hypot(q.x - p.x, q.z - p.z) > .0001) {
                point = q;
                velocity = v;
                break;
            }
        }
    }
    const moved = Math.hypot(point.x - p.x, point.z - p.z);
    if (gap < .08)
        return { point: p, velocity: { x: 0, z: 0 }, blockedSeconds: 0 };
    return { point, velocity, blockedSeconds: moved < .0001 || separation > 12 ? state.blockedSeconds + dt : 0 };
}
// Fast travel uses permanent victories, not the current encounter reset list.
export function clearedTowerFloors(defeated: readonly string[]): number {
    return contiguousClears(firstTowerEncounters, encounters => encounters.every(e => defeated.includes(e.id)));
}
export type TowerDefinition = {
    id: 'first' | 'echo';
    floors: readonly Zone[];
    outside: Zone;
    exit: Point;
};
export const TOWERS: readonly TowerDefinition[] = [
    { id: 'first', floors: TOWER_ZONES, outside: 'clearing', exit: TOWER_GATE },
    { id: 'echo', floors: ECHO_ZONES.slice(0, echoReleasedFloors()), outside: 'valley', exit: ECHO_RETURN },
];
export function towerDefinition(zone: Zone): TowerDefinition | undefined {
    return TOWERS.find(tower => tower.floors.includes(zone));
}
export function towerTravelDefinition(zone: Zone): TowerDefinition | undefined {
    return towerDefinition(zone) ?? TOWERS.find(tower => tower.outside === zone);
}
export function towerClearedCount(tower: TowerDefinition, defeated: readonly string[], echo: EchoProgress): number {
    return tower.id === 'echo' ? echo.cleared : clearedTowerFloors(defeated);
}
export function canOpenTowerTravel(zone: Zone, position: Point, defeated: readonly string[], crafted: readonly string[], inBattle = false, echo: EchoProgress = noEchoProgress): boolean {
    if (inBattle)
        return false;
    if (isEchoTower(zone) || atEchoGate(position, zone))
        return echo.open;
    return isTower(zone) || (zone === 'clearing' && gateFor(position, zone) === 'tower' && towerUnlocked(defeated, crafted));
}
// 0 means the entrance outside. Only completed floors may be selected.
export function towerFastDestination(zone: Zone, position: Point, target: number, defeated: readonly string[], crafted: readonly string[], inBattle = false, echo: EchoProgress = noEchoProgress): {
    zone: Zone;
    position: Point;
} | null {
    if (!canOpenTowerTravel(zone, position, defeated, crafted, inBattle, echo) || !Number.isInteger(target))
        return null;
    const tower = towerTravelDefinition(zone);
    if (!tower)
        return null;
    if (target === 0)
        return tower.floors.includes(zone) ? { zone: tower.outside, position: { ...tower.exit } } : null;
    const open = tower.id === 'echo' ? echo.open : towerUnlocked(defeated, crafted);
    const next = clearedDestination(tower.floors, zone, target, towerClearedCount(tower, defeated, echo), open);
    return next && freePoint(TOWER_RETURN, next) ? { zone: next, position: { ...TOWER_RETURN } } : null;
}
