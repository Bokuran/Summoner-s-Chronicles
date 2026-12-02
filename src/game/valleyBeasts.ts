import type { Beast } from './battle.ts';
export const VALLEY_BEASTS = {
    veilram: { id: 'veilram', name: 'Ростковый баран', element: 'nature', rarity: 'Редкий', level: 12, hp: 245, attack: 43, defense: 23, speed: 95 },
    glintnewt: { id: 'glintnewt', name: 'Стеклянный тритон', element: 'water', rarity: 'Эпический', level: 14, hp: 275, attack: 51, defense: 20, speed: 115 },
    chimeowl: { id: 'chimeowl', name: 'Эховый сыч', element: 'lightning', rarity: 'Эпический', level: 16, hp: 288, attack: 59, defense: 23, speed: 120 },
    faultmole: { id: 'faultmole', name: 'Ониксовый крот', element: 'earth', rarity: 'Легендарный', level: 17, hp: 330, attack: 61, defense: 31, speed: 70 },
} as const satisfies Record<string, Beast>;
export type ValleyBeastId = keyof typeof VALLEY_BEASTS;
export const VALLEY_IDS = Object.keys(VALLEY_BEASTS) as ValleyBeastId[];
export const VALLEY_XP = { veilram: 235, glintnewt: 260, chimeowl: 300, faultmole: 335 } as const;
