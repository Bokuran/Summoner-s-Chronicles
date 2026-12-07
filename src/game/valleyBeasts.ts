import type { Beast } from './battle.ts';
export const VALLEY_BEASTS = {
    veilram: { id: 'veilram', name: 'Ростковый баран', element: 'nature', rarity: 'Редкий', level: 12, hp: 245, attack: 43, defense: 23, speed: 95 },
    glintnewt: { id: 'glintnewt', name: 'Стеклянный тритон', element: 'water', rarity: 'Эпический', level: 14, hp: 275, attack: 51, defense: 20, speed: 115 },
    chimeowl: { id: 'chimeowl', name: 'Эховый сыч', element: 'lightning', rarity: 'Эпический', level: 16, hp: 288, attack: 59, defense: 23, speed: 120 },
    faultmole: { id: 'faultmole', name: 'Ониксовый крот', element: 'earth', rarity: 'Легендарный', level: 17, hp: 330, attack: 61, defense: 31, speed: 70 },
    dawnstag: { id: 'dawnstag', name: 'Заревный олень', element: 'nature', rarity: 'Легендарный', level: 23, hp: 420, attack: 72, defense: 35, speed: 98 },
    amberlynx: { id: 'amberlynx', name: 'Янтарная рысь', element: 'fire', rarity: 'Эпический', level: 26, hp: 380, attack: 83, defense: 27, speed: 142 },
    stargolem: { id: 'stargolem', name: 'Звёздный голем', element: 'earth', rarity: 'Легендарный', level: 29, hp: 500, attack: 79, defense: 45, speed: 58 },
    mistowl: { id: 'mistowl', name: 'Туманный филин', element: 'air', rarity: 'Эпический', level: 28, hp: 390, attack: 82, defense: 29, speed: 132 },
    sunjackal: { id: 'sunjackal', name: 'Солнечная рысь', element: 'fire', rarity: 'Эпический', level: 30, hp: 405, attack: 89, defense: 29, speed: 145 },
    reedserpent: { id: 'reedserpent', name: 'Камышовый филин', element: 'water', rarity: 'Эпический', level: 27, hp: 395, attack: 76, defense: 33, speed: 119 },
    mossstag: { id: 'mossstag', name: 'Изумрудный голем', element: 'nature', rarity: 'Легендарный', level: 30, hp: 535, attack: 76, defense: 46, speed: 74 },
    stormlynx: { id: 'stormlynx', name: 'Грозовая рысь', element: 'lightning', rarity: 'Эпический', level: 31, hp: 420, attack: 91, defense: 31, speed: 147 },
    frostgolem: { id: 'frostgolem', name: 'Ледяной голем', element: 'water', rarity: 'Легендарный', level: 32, hp: 565, attack: 82, defense: 49, speed: 60 },
    ashowl: { id: 'ashowl', name: 'Пепельный филин', element: 'fire', rarity: 'Эпический', level: 31, hp: 415, attack: 88, defense: 31, speed: 137 },
    runelynx: { id: 'runelynx', name: 'Рунная рысь', element: 'earth', rarity: 'Эпический', level: 32, hp: 460, attack: 91, defense: 37, speed: 120 },
    auroraowl: { id: 'auroraowl', name: 'Полярный филин', element: 'air', rarity: 'Легендарный', level: 33, hp: 445, attack: 94, defense: 34, speed: 144 },
} as const satisfies Record<string, Beast>;
export type ValleyBeastId = keyof typeof VALLEY_BEASTS;
export const VALLEY_IDS = Object.keys(VALLEY_BEASTS) as ValleyBeastId[];
export const VALLEY_XP = { mistowl: 510, amberlynx: 480, stargolem: 540, dawnstag: 440, veilram: 235, glintnewt: 260, chimeowl: 300, faultmole: 335, sunjackal: 600, reedserpent: 540, mossstag: 600, stormlynx: 620, frostgolem: 640, ashowl: 620, runelynx: 640, auroraowl: 660 } as const;
