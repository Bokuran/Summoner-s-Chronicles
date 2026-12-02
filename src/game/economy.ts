import { treasureGold } from './exploration.ts';
import { huntGold } from './loot.ts';
import { storyGold } from './story.ts';
import { questGold } from './quests.ts';
import { XP_REWARDS, currentHp, scaledBeast, type BeastId, type EnemyId, type Health, type Progress } from './battle.ts';
import type { Bag } from './inventory.ts';
export const START_GOLD = 30;
export const PRICES = { wood: { buy: 6, sell: 3 }, ore: { buy: 10, sell: 5 }, herb: { buy: 4, sell: 2 }, silver: { buy: 18, sell: 9 }, rune: { buy: 28, sell: 14 }, echoReed: { buy: 9, sell: 4 }, veinOre: { buy: 16, sell: 7 } } as const;
export const POTION_PRICE = 12;
export const POTION_HEAL = .4;
export const POTION_HERBS = 2;
export type MarketMaterial = keyof typeof PRICES;
export const MARKET_MATERIALS = Object.keys(PRICES) as MarketMaterial[];
export type TradeId = MarketMaterial | 'potion';
export const ALL_MARKET_ITEMS: readonly TradeId[] = [...MARKET_MATERIALS, 'potion'];
export const MARKET_ITEMS: readonly TradeId[] = ALL_MARKET_ITEMS.filter(id => id !== 'echoReed' && id !== 'veinOre');
export const marketItems = (zone: string) => zone === 'city2' ? ALL_MARKET_ITEMS : MARKET_ITEMS;
export const TRADE_QUANTITIES = [1, 5, 10] as const;
export type Economy = {
    bought: Partial<Record<TradeId, number>>;
    sold: Partial<Record<TradeId, number>>;
    used: number;
    brewed?: number;
};
export const emptyEconomy = (): Economy => ({ bought: {}, sold: {}, used: 0 });
export const goldReward = (id: EnemyId) => XP_REWARDS[id] / 2;
export function goldBalance(bag: Bag, progress: Progress): number {
    const e = bag.economy ?? emptyEconomy();
    let gold = START_GOLD + treasureGold(bag) + huntGold(bag.hunts) + questGold(bag) + storyGold(bag) + progress.defeated.reduce((n, id) => n + goldReward(id as EnemyId), 0);
    for (const id of MARKET_MATERIALS)
        gold += (e.sold[id] ?? 0) * PRICES[id].sell - (e.bought[id] ?? 0) * PRICES[id].buy;
    return gold - (e.bought.potion ?? 0) * POTION_PRICE + (e.sold.potion ?? 0) * 6;
}
export const potionCount = (bag: Bag) => (bag.economy?.bought.potion ?? 0) + (bag.economy?.brewed ?? 0) - (bag.economy?.sold.potion ?? 0) - (bag.economy?.used ?? 0);
export const tradeCount = (bag: Bag, id: TradeId) => id === 'potion' ? potionCount(bag) : bag.items[id] ?? 0;
export const price = (id: TradeId, mode: 'buy' | 'sell') => id === 'potion' ? (mode === 'buy' ? POTION_PRICE : 6) : PRICES[id][mode];
export function trade(bag: Bag, progress: Progress, id: TradeId, mode: 'buy' | 'sell', atMerchant: boolean, quantity = 1, zone = 'city'): Bag {
    if (!Number.isSafeInteger(quantity) || quantity < 1 || quantity > 10 || !atMerchant || !marketItems(zone).includes(id) || !(mode === 'buy' || mode === 'sell'))
        return bag;
    if (mode === 'buy' ? goldBalance(bag, progress) < price(id, mode) * quantity : tradeCount(bag, id) < quantity)
        return bag;
    const e = bag.economy ?? emptyEconomy(), key = mode === 'buy' ? 'bought' : 'sold';
    const count = (e[key][id] ?? 0) + quantity;
    if (count > 1000000)
        return bag;
    const economy = { ...e, [key]: { ...e[key], [id]: count } };
    return { ...bag, economy, items: id === 'potion' ? bag.items : { ...bag.items, [id]: tradeCount(bag, id) + (mode === 'buy' ? quantity : -quantity) } };
}
export function usePotion(bag: Bag, progress: Progress, health: Health, id: BeastId, inBattle: boolean): {
    bag: Bag;
    health: Health;
} {
    if (inBattle || !progress.cards.includes(id) || potionCount(bag) <= 0)
        return { bag, health };
    const hp = currentHp(id, progress, health), max = scaledBeast(id, progress).hp;
    if (hp <= 0 || hp >= max)
        return { bag, health };
    const e = bag.economy ?? emptyEconomy();
    return { bag: { ...bag, economy: { ...e, used: e.used + 1 } }, health: { ...health, [id]: Math.min(max, hp + Math.ceil(max * POTION_HEAL)) } };
}
// The same potion is shared by the shop, brewing and inventory.
export function brewPotion(bag: Bag, atAlchemy: boolean, inBattle: boolean): Bag {
    if (!atAlchemy || inBattle || (bag.items.herb ?? 0) < POTION_HERBS)
        return bag;
    const e = bag.economy ?? emptyEconomy(), brewed = (e.brewed ?? 0) + 1;
    if (brewed > 1000000)
        return bag;
    return { ...bag, items: { ...bag.items, herb: (bag.items.herb ?? 0) - POTION_HERBS }, economy: { ...e, brewed } };
}
