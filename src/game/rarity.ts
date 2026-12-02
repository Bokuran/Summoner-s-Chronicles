export const RARITY_COLORS: Record<string, string> = { 'Обычный': '#c4cbd0', 'Необычный': '#91dc9a', 'Редкий': '#80baff', 'Эпический': '#c8a4ff', 'Легендарный': '#ffd078', 'Мифический': '#ff8296' };
export const rarityColor = (rarity: string) => RARITY_COLORS[rarity] ?? RARITY_COLORS['Обычный'];
