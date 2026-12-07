import type { BeastId, Element } from './battle.ts';
import { RARITIES } from './collection.ts';
// Stable printed numbers are independent of acquisition order, rarity and level.
export const CARD_NUMBERS: Readonly<Record<BeastId, number>> = Object.freeze({ aqua: 1, moss: 2, ember: 3, spark: 4, stone: 5, gale: 6, wisp: 7, sentinel: 8, fern: 9, moon: 10, obsidian: 11, storm: 12, frost: 13, glacier: 14, cinder: 15, basalt: 16, thorn: 17, ray: 18, tide: 19, phoenix: 20, quartz: 21, harpy: 22, scarab: 23, leviathan: 24, eclipse: 25, iron: 26, aether: 27, veilram: 28, glintnewt: 29, chimeowl: 30, faultmole: 31, dawnstag: 32, amberlynx: 33, stargolem: 34, mistowl: 35, auroraowl: 43, runelynx: 42, ashowl: 41, frostgolem: 40, stormlynx: 39, mossstag: 38, reedserpent: 37, sunjackal: 36 });
export const CARD_SET = 'SC';
export const cardNumber = (id: BeastId) => `${CARD_SET} ${String(CARD_NUMBERS[id]).padStart(3, '0')}`;
export const rarityRank = (rarity: string) => Math.max(1, RARITIES.findIndex(r => r === rarity) + 1);
export const ELEMENT_SIGILS: Readonly<Record<Element, string>> = Object.freeze({ water: '◈', fire: '✦', nature: '❧', lightning: 'ϟ', earth: '◆', air: '❖' });
