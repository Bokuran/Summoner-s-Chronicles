import { BEASTS, type Progress, type EnemyId } from './battle.ts';
import type { Bag } from './inventory.ts';
import { ALL_RESOURCES } from './inventory.ts';
import { BESTIARY_IDS } from './bestiary.ts';
import { completedContracts, QUEST_IDS } from './quests.ts';
import { ALL_TREASURES, REGIONS, WAYPOINTS } from './exploration.ts';
import { echoProgress } from './echoTower.ts';
import { clearedTowerFloors } from './world.ts';
import { craftHistory } from './equipment.ts';
export const ACHIEVEMENT_CATEGORIES = ['collection', 'hunt', 'tower', 'world', 'craft'] as const;
export type AchievementCategory = typeof ACHIEVEMENT_CATEGORIES[number];
export const ACHIEVEMENT_CATEGORY_NAMES: Record<AchievementCategory, string> = { collection: 'Коллекция', hunt: 'Охота', tower: 'Башни', world: 'Приключения', craft: 'Ремесло' };
export function achievementMetrics(progress: Progress, bag: Bag) {
    const owned = BESTIARY_IDS.filter(id => progress.cards.includes(id));
    const defeated = BESTIARY_IDS.filter(id => id !== 'aqua' && progress.defeated.includes(id));
    const echo = echoProgress(bag.quests?.claimed, bag.exploration?.treasures);
    return {
        owned: owned.length, known: BESTIARY_IDS.filter(id => owned.includes(id) || defeated.includes(id)).length,
        elements: new Set(owned.map(id => BEASTS[id].element)).size,
        legendary: owned.filter(id => BEASTS[id].rarity === 'Легендарный').length,
        // A first win is recorded in defeated even in pre-ledger saves. Repeats are separate.
        wins: defeated.reduce((sum, id) => sum + 1 + (bag.hunts?.[id as EnemyId]?.repeats ?? 0), 0),
        repeats: defeated.reduce((sum, id) => sum + (bag.hunts?.[id as EnemyId]?.repeats ?? 0), 0),
        tower: clearedTowerFloors(progress.defeated), echo: echo.cleared, star: echo.star?.cleared ?? 0,
        starRepeats: bag.exploration?.starRepeats ?? 0,
        regions: REGIONS.filter(id => bag.exploration?.visited.includes(id)).length,
        waypoints: WAYPOINTS.filter(w => bag.exploration?.waypoints.includes(w.id)).length,
        treasures: ALL_TREASURES.filter(t => bag.exploration?.treasures.includes(t.id)).length,
        contracts: completedContracts(bag), gathered: ALL_RESOURCES.filter(r => bag.gathered.includes(r.id)).length,
        crafted: craftHistory(bag).length,
    };
}
type Metric = keyof ReturnType<typeof achievementMetrics>;
type Definition = {
    id: string;
    category: AchievementCategory;
    metric: Metric;
    goal: number;
    name: string;
    description: string;
    title: string;
    tier: 1 | 2 | 3;
};
export const ACHIEVEMENTS = [
    { id: 'collection-5', category: 'collection', metric: 'owned', goal: 5, name: 'Первые спутники', description: 'Соберите 5 видов зверей.', title: 'Друг зверей', tier: 1 },
    { id: 'collection-20', category: 'collection', metric: 'owned', goal: 20, name: 'Большая стая', description: 'Соберите 20 видов зверей.', title: 'Хранитель стаи', tier: 2 },
    { id: 'collection-all', category: 'collection', metric: 'owned', goal: BESTIARY_IDS.length, name: 'Живая энциклопедия', description: 'Соберите все виды зверей.', title: 'Повелитель зверей', tier: 3 },
    { id: 'known-all', category: 'collection', metric: 'known', goal: BESTIARY_IDS.length, name: 'Ни одной тайны', description: 'Изучите все виды в бестиарии.', title: 'Знаток зверей', tier: 3 },
    { id: 'elements-all', category: 'collection', metric: 'elements', goal: new Set(Object.values(BEASTS).map(b => b.element)).size, name: 'Круг стихий', description: 'Получите зверей всех стихий.', title: 'Друг стихий', tier: 2 },
    { id: 'legendary-first', category: 'collection', metric: 'legendary', goal: 1, name: 'Встреча с легендой', description: 'Получите легендарного зверя.', title: 'Искатель легенд', tier: 2 },
    { id: 'hunt-1', category: 'hunt', metric: 'wins', goal: 1, name: 'Первая победа', description: 'Победите дикого коллекционного зверя.', title: 'Охотник', tier: 1 },
    { id: 'hunt-25', category: 'hunt', metric: 'wins', goal: 25, name: 'Опытный следопыт', description: 'Одержите 25 побед над коллекционными зверями.', title: 'Следопыт', tier: 2 },
    { id: 'hunt-100', category: 'hunt', metric: 'wins', goal: 100, name: 'Сотня побед', description: 'Одержите 100 побед над коллекционными зверями.', title: 'Мастер охоты', tier: 3 },
    { id: 'repeat-10', category: 'hunt', metric: 'repeats', goal: 10, name: 'По старому следу', description: 'Одержите 10 повторных побед над коллекционными зверями.', title: 'Неутомимый', tier: 1 },
    { id: 'repeat-50', category: 'hunt', metric: 'repeats', goal: 50, name: 'Вечный дозор', description: 'Одержите 50 повторных побед над коллекционными зверями.', title: 'Вечный дозорный', tier: 3 },
    { id: 'tower-5', category: 'tower', metric: 'tower', goal: 5, name: 'На полпути к небу', description: 'Пройдите первые пять этажей первой башни.', title: 'Восходящий', tier: 1 },
    { id: 'tower-10', category: 'tower', metric: 'tower', goal: 10, name: 'Покоритель башни', description: 'Завершите первую башню.', title: 'Покоритель высот', tier: 2 },
    { id: 'echo-10', category: 'tower', metric: 'echo', goal: 10, name: 'Голос кристаллов', description: 'Завершите Башню кристального эха.', title: 'Хранитель эха', tier: 3 },
    { id: 'star-10', category: 'tower', metric: 'star', goal: 10, name: 'За гранью созвездий', description: 'Завершите Башню звёздной печати.', title: 'Звёздный венценосец', tier: 3 },
    { id: 'star-repeat-3', category: 'tower', metric: 'starRepeats', goal: 3, name: 'Вызов вечности', description: 'Трижды победите Сидериса повторно.', title: 'Победитель вечности', tier: 3 },
    { id: 'regions-5', category: 'world', metric: 'regions', goal: 5, name: 'Дальняя дорога', description: 'Посетите пять областей.', title: 'Странник', tier: 1 },
    { id: 'regions-all', category: 'world', metric: 'regions', goal: REGIONS.length, name: 'Весь горизонт', description: 'Посетите все области атласа.', title: 'Первопроходец', tier: 3 },
    { id: 'waypoints-all', category: 'world', metric: 'waypoints', goal: WAYPOINTS.length, name: 'Огни на горизонте', description: 'Активируйте все маяки.', title: 'Хранитель маяков', tier: 2 },
    { id: 'treasures-5', category: 'world', metric: 'treasures', goal: 5, name: 'Под слоем пыли', description: 'Откройте пять тайников мира.', title: 'Искатель сокровищ', tier: 1 },
    { id: 'contracts-5', category: 'world', metric: 'contracts', goal: 5, name: 'Доверие гильдии', description: 'Сдайте пять поручений.', title: 'Друг гильдии', tier: 1 },
    { id: 'contracts-all', category: 'world', metric: 'contracts', goal: QUEST_IDS.length, name: 'Легенда гильдии', description: 'Сдайте все поручения.', title: 'Легенда гильдии', tier: 3 },
    { id: 'gather-10', category: 'craft', metric: 'gathered', goal: 10, name: 'Дары земли', description: 'Соберите ресурсы в десяти разных точках.', title: 'Собиратель', tier: 1 },
    { id: 'gather-all', category: 'craft', metric: 'gathered', goal: ALL_RESOURCES.length, name: 'Знаток местности', description: 'Соберите ресурсы во всех точках.', title: 'Знаток земли', tier: 3 },
    { id: 'craft-1', category: 'craft', metric: 'crafted', goal: 1, name: 'Первая искра', description: 'Создайте первый предмет экипировки.', title: 'Подмастерье', tier: 1 },
    { id: 'craft-10', category: 'craft', metric: 'crafted', goal: 10, name: 'Звон наковальни', description: 'Создайте десять предметов экипировки, включая разобранные.', title: 'Мастер кузницы', tier: 2 },
] as const satisfies readonly Definition[];
export type AchievementId = typeof ACHIEVEMENTS[number]['id'];
export function achievementProgress(progress: Progress, bag: Bag) {
    const metrics = achievementMetrics(progress, bag);
    return ACHIEVEMENTS.map(a => ({ ...a, count: Math.min(a.goal, metrics[a.metric]), unlocked: metrics[a.metric] >= a.goal }));
}
export type AchievementEntry = ReturnType<typeof achievementProgress>[number];
export function unlockedAchievements(progress: Progress, bag: Bag): AchievementId[] {
    return achievementProgress(progress, bag).filter(a => a.unlocked).map(a => a.id);
}
export function newlyUnlocked(previous: readonly AchievementId[], current: readonly AchievementId[]): AchievementId[] {
    return current.filter(id => !previous.includes(id));
}
export function availableTitle(id: unknown, progress: Progress, bag: Bag): AchievementEntry | undefined {
    return achievementProgress(progress, bag).find(a => a.id === id && a.unlocked);
}
export function chooseAchievementTitle(bag: Bag, progress: Progress, id: AchievementId | null, inBattle: boolean): Bag {
    if (inBattle || (id !== null && !availableTitle(id, progress, bag)))
        return bag;
    if ((bag.achievementTitle ?? null) === id)
        return bag;
    const next = { ...bag };
    if (id === null)
        delete next.achievementTitle;
    else
        next.achievementTitle = id;
    return next;
}
