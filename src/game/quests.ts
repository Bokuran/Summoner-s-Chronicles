import { changeGold } from './wallet.ts';
import { STAR_TRIALS } from './starTower.ts';
import { craftHistory } from './equipment.ts';
import { recipeCount } from './equipment.ts';
import { gatheredInZone, FOREST_RESOURCES, VALLEY_RESOURCES, type Bag } from './inventory.ts';
import type { Progress } from './battle.ts';
export const QUESTS = {
    initiation: { name: 'Первый контракт', description: 'Победи Мохового лиса и Пепельного волка.', goal: 2, gold: 25 },
    supplies: { name: 'Запасы для экспедиции', description: 'Собери ресурсы во всех шести точках поляны.', goal: 6, gold: 20 },
    forge: { name: 'Подготовка призывателя', description: 'Изготовь хотя бы один предмет у Эйры.', goal: 1, gold: 20 },
    forest: { name: 'Шёпот древних руин', description: 'Победи Папоротникового хранителя и Лунного шакала.', goal: 2, gold: 50 },
    seals: { name: 'Две печати', description: 'Победи всех четырёх дозорных первых двух этажей башни.', goal: 4, gold: 75 },
    elements: { name: 'Шесть стихий', description: 'Победи Грозового хорька, Каменного барса и Ветряного лиса.', goal: 3, gold: 45 },
    arsenal: { name: 'Арсенал экспедиции', description: 'Изготовь четыре разных предмета экипировки.', goal: 4, gold: 40 },
    forestSupplies: { name: 'Запасы Лунного берега', description: 'Собери ресурсы во всех шести точках Шепчущего леса.', goal: 6, gold: 35 },
    middleSeals: { name: 'Путь исследователя', description: 'Победи всех дозорных этажей 3–6.', goal: 8, gold: 100 },
    upperSeals: { name: 'На пороге вершины', description: 'Победи всех дозорных этажей 7–9.', goal: 6, gold: 120 },
    echoSurvey: { name: 'Разведка Кристальной долины', description: 'Собери эховый тростник в обеих точках и исследуй печать у резонатора.', goal: 3, gold: 35 },
    echoWatch: { name: 'Соседи резонатора', description: 'Победи любых двух разных зверей Кристальной долины.', goal: 2, gold: 55 },
    echoChorus: { name: 'Разорванный хор', description: 'Победи Кордиса на пятом этаже Башни Эха.', goal: 1, gold: 90 },
    echoSilence: { name: 'Последняя нота', description: 'Победи Ноктиля на десятом этаже Башни Эха.', goal: 1, gold: 160 },
    echoArchive: { name: 'Архив за тишиной', description: 'Открой три рунических тайника Башни Эха на этажах 6–8.', goal: 3, gold: 110 },
    valleyPatrol: { name: 'Возвращение резонанса', description: 'Одержи шесть повторных побед над зверями Кристальной долины.', goal: 6, gold: 100 },
    resonanceForge: { name: 'Оружие нового пути', description: 'Выкуй Печать хора и Сердце резонатора у Эйры.', goal: 2, gold: 120 },
    dawnHunt: { name: 'Свет за горизонтом', description: 'Победи Заревного оленя на севере Кристальной долины. Получение карточки не обязательно.', goal: 1, gold: 150 },
    groveSurvey: { name: 'Золотой след', description: 'Открой маяк Златолесья и исследуй печать солнечной арки.', goal: 2, gold: 180 },
    ridgeSurvey: { name: 'За звёздной печатью', description: 'Открой маяк Сумерек и исследуй печать звёздного тракта.', goal: 2, gold: 220 },
    starCrown: { name: 'Сердце созвездий', description: 'После исследования двух печатей войди в Башню звёздной печати на севере Сумеречного кряжа. Пройди все десять испытаний.', goal: 10, gold: 400 },
    frontierHunt: { name: 'Стражи восточного тракта', description: 'Победи Янтарную рысь в Златолесье и Звёздного голема в Сумеречном кряже. Карточки не обязательны.', goal: 2, gold: 180 },
    frontierCaches: { name: 'Наследие экспедиции', description: 'Открой ларь лесных хранителей в Златолесье и тайник геолога в Сумеречном кряже.', goal: 2, gold: 100 },
    frontierPatrol: { name: 'Дозор созвездий', description: 'Одержи по три повторные победы над Янтарной рысью и Звёздным големом.', goal: 6, gold: 240 },
    frontierMastery: { name: 'Восемь хранителей тракта', description: 'Победи восемь новых зверей Златолесья и Сумеречного кряжа.', goal: 8, gold: 320 },
    starRematch: { name: 'Осколки вечности', description: 'Одержи три повторные победы над Сидерисом.', goal: 3, gold: 300 },
    guardian: { name: 'Легенда о хранителе', description: 'Победи Аэриона на десятом этаже башни.', goal: 1, gold: 150 },
} as const;
export type QuestId = keyof typeof QUESTS;
export type QuestLedger = {
    accepted: QuestId[];
    claimed: QuestId[];
};
export const QUEST_IDS = Object.keys(QUESTS) as QuestId[];
export const LEGACY_QUEST_IDS = ['initiation', 'supplies', 'forge', 'forest', 'seals'] as const;
export type Guild = 'city' | 'city2';
export const GUILD_RANKS = [{ name: 'Новичок', min: 0 }, { name: 'Искатель', min: 2 }, { name: 'Следопыт', min: 5 }, { name: 'Мастер', min: 8 }, { name: 'Хранитель', min: 11 }] as const;
const LOCAL_CONTRACTS: Partial<Record<QuestId, {
    guild: Guild;
    min: number;
}>> = { echoSurvey: { guild: 'city2', min: 0 }, echoWatch: { guild: 'city2', min: 0 }, elements: { guild: 'city', min: 2 }, arsenal: { guild: 'city', min: 2 }, forestSupplies: { guild: 'city2', min: 0 }, middleSeals: { guild: 'city2', min: 5 }, upperSeals: { guild: 'city2', min: 8 }, guardian: { guild: 'city2', min: 8 }, echoChorus: { guild: 'city2', min: 8 }, echoSilence: { guild: 'city2', min: 11 }, echoArchive: { guild: 'city2', min: 0 }, valleyPatrol: { guild: 'city2', min: 0 }, resonanceForge: { guild: 'city2', min: 0 }, dawnHunt: { guild: 'city2', min: 0 }, groveSurvey: { guild: 'city2', min: 0 }, ridgeSurvey: { guild: 'city2', min: 0 }, starCrown: { guild: 'city2', min: 0 }, frontierHunt: { guild: 'city2', min: 0 }, frontierCaches: { guild: 'city2', min: 0 }, frontierPatrol: { guild: 'city2', min: 0 }, frontierMastery: { guild: 'city2', min: 0 }, starRematch: { guild: 'city2', min: 0 } };
export const guildAllows = (id: QuestId, guild: Guild) => QUEST_IDS.includes(id) && (!LOCAL_CONTRACTS[id] || LOCAL_CONTRACTS[id]?.guild === guild);
export const questGuildName = (id: QuestId) => LOCAL_CONTRACTS[id]?.guild === 'city2' ? 'Рен · Лунный берег' : LOCAL_CONTRACTS[id]?.guild === 'city' ? 'Лира · Рассветная гавань' : 'Любая гильдия';
export const requiredContracts = (id: QuestId) => LOCAL_CONTRACTS[id]?.min ?? 0;
export const CHAPTER_III = ['echoArchive', 'valleyPatrol', 'resonanceForge', 'dawnHunt', 'groveSurvey', 'ridgeSurvey', 'starCrown', 'frontierHunt', 'frontierCaches', 'frontierPatrol', 'frontierMastery', 'starRematch'] as const;
export function questPrerequisites(id: QuestId): readonly QuestId[] { const i = CHAPTER_III.indexOf(id as typeof CHAPTER_III[number]); return i < 0 ? [] : i === 0 ? ['echoSurvey', 'echoWatch', 'echoChorus', 'echoSilence'] : [CHAPTER_III[i - 1]]; }
export function questUnlocked(id: QuestId, bag: Bag) { return completedContracts(bag) >= requiredContracts(id) && questPrerequisites(id).every(q => bag.quests?.claimed.includes(q)); }
export const completedContracts = (bag: Bag) => QUEST_IDS.filter(id => bag.quests?.claimed.includes(id)).length;
export function guildRank(bag: Bag) { const count = completedContracts(bag); const index = GUILD_RANKS.reduce((a, r, i) => count >= r.min ? i : a, 0); return { rank: GUILD_RANKS[index], next: GUILD_RANKS[index + 1] ?? null, count }; }
export function questProgress(id: QuestId, bag: Bag, progress: Progress): number {
    const wins = (ids: string[]) => ids.filter(x => progress.defeated.includes(x)).length;
    switch (id) {
        case 'initiation': return wins(['moss', 'ember']);
        case 'supplies': return gatheredInZone('clearing', bag.gathered);
        case 'forge': return Math.min(1, craftHistory(bag).length);
        case 'forest': return wins(['fern', 'moon']);
        case 'seals': return wins(['wisp', 'sentinel', 'obsidian', 'storm']);
        case 'elements': return wins(['spark', 'stone', 'gale']);
        case 'arsenal': return Math.min(4, recipeCount(bag));
        case 'forestSupplies': return FOREST_RESOURCES.filter(r => bag.gathered.includes(r.id)).length;
        case 'middleSeals': return wins(['frost', 'glacier', 'cinder', 'basalt', 'thorn', 'ray', 'tide', 'phoenix']);
        case 'upperSeals': return wins(['quartz', 'harpy', 'scarab', 'leviathan', 'eclipse', 'iron']);
        case 'echoSurvey': return VALLEY_RESOURCES.filter(r => r.kind === 'echoReed' && bag.gathered.includes(r.id)).length + Number(!!bag.exploration?.treasures.includes('echo-survey-seal'));
        case 'echoWatch': return Math.min(2, wins(['veilram', 'glintnewt', 'chimeowl', 'faultmole', 'dawnstag']));
        case 'echoChorus': return Number(!!bag.exploration?.treasures.includes('echo-cordis'));
        case 'echoSilence': return Number(!!bag.exploration?.treasures.includes('echo-noctyl'));
        case 'echoArchive': return (['echo-garden-cache', 'echo-mirror-cache', 'echo-resonator-cache'] as const).filter(k => bag.exploration?.treasures.includes(k)).length;
        case 'valleyPatrol': return Math.min(6, (['veilram', 'glintnewt', 'chimeowl', 'faultmole', 'dawnstag'] as const).reduce((n, k) => n + (bag.hunts?.[k]?.repeats ?? 0), 0));
        case 'resonanceForge': return ['chorusSeal', 'resonanceHeart'].filter(k => craftHistory(bag).some(g => g.split(':')[0] === k)).length;
        case 'dawnHunt': return wins(['dawnstag']);
        case 'groveSurvey': return Number(!!bag.exploration?.waypoints.includes('golden')) + Number(!!bag.exploration?.treasures.includes('grove-sun-seal'));
        case 'ridgeSurvey': return Number(!!bag.exploration?.waypoints.includes('twilight')) + Number(!!bag.exploration?.treasures.includes('ridge-star-seal'));
        case 'starCrown': return STAR_TRIALS.filter(t => bag.exploration?.treasures.includes(t.id)).length;
        case 'frontierHunt': return wins(['amberlynx', 'stargolem']);
        case 'frontierCaches': return (['grove-wood-cache', 'ridge-miner-cache'] as const).filter(k => bag.exploration?.treasures.includes(k)).length;
        case 'frontierMastery': return wins(['sunjackal', 'reedserpent', 'mossstag', 'stormlynx', 'frostgolem', 'ashowl', 'runelynx', 'auroraowl']);
        case 'starRematch': return Math.min(3, bag.exploration?.starRepeats ?? 0);
        case 'frontierPatrol': return Math.min(3, bag.hunts?.amberlynx?.repeats ?? 0) + Math.min(3, bag.hunts?.stargolem?.repeats ?? 0);
        case 'guardian': return wins(['aether']);
    }
}
export function questStatus(id: QuestId, bag: Bag, progress: Progress): 'locked' | 'available' | 'active' | 'ready' | 'claimed' {
    if (bag.quests?.claimed.includes(id))
        return 'claimed';
    if (!bag.quests?.accepted.includes(id))
        return questUnlocked(id, bag) ? 'available' : 'locked';
    return questProgress(id, bag, progress) >= QUESTS[id].goal ? 'ready' : 'active';
}
export function acceptQuest(bag: Bag, id: QuestId, atGuild: boolean, guild: Guild = 'city'): Bag {
    if (!atGuild || !guildAllows(id, guild) || !questUnlocked(id, bag) || bag.quests?.accepted.includes(id))
        return bag;
    const q = bag.quests ?? { accepted: [], claimed: [] };
    return { ...bag, quests: { ...q, accepted: [...q.accepted, id] } };
}
export function claimQuest(bag: Bag, progress: Progress, id: QuestId, atGuild: boolean, guild: Guild = 'city'): Bag {
    if (!atGuild || !guildAllows(id, guild) || questStatus(id, bag, progress) !== 'ready' || !bag.quests)
        return bag;
    return changeGold({ ...bag, quests: { ...bag.quests, claimed: [...bag.quests.claimed, id] } }, QUESTS[id].gold);
}
export function questGold(bag: Bag): number { return (bag.quests?.claimed ?? []).reduce((n, id) => n + QUESTS[id].gold, 0); }
// The mentor introduces the existing first contract; guild rewards remain single-claim.
export function mentorChapter(bag: Bag, progress: Progress): {
    title: string;
    text: string;
    canBegin: boolean;
} {
    if (progress.defeated.includes('aether'))
        return { title: 'Глава I · Сердце башни', text: 'Ты раскрыл все десять печатей и победил Аэриона. Знак на его короне совпадает с рисунком из древних руин. Башня — не просто тюрьма: она удерживала нечто за пределами нашего мира. Это только начало расследования. Первая башня пройдена!', canBegin: false };
    if (progress.defeated.includes('wisp') && !bag.quests?.accepted.includes('initiation'))
        return { title: 'Пролог · Первый контракт', text: 'Ты уже знаешь дорогу к башне. Зарегистрируй первый контракт и получи награду у Лиры.', canBegin: true };
    if (progress.defeated.includes('eclipse') && progress.defeated.includes('iron'))
        return { title: 'Глава I · Знак затмения', text: 'Девять печатей открыты. За последней дверью скрывается страж башни. Подготовь команду: северный портал ведёт к вершине.', canBegin: false };
    if (progress.defeated.includes('scarab') && progress.defeated.includes('leviathan'))
        return { title: 'Глава I · Перед последней печатью', text: 'Восемь печатей открыты. Знак в рунах становится яснее. Девятый этаж открыт; там ждут последние дозорные.', canBegin: false };
    if (progress.defeated.includes('quartz') && progress.defeated.includes('harpy'))
        return { title: 'Глава I · Кварцевый след', text: 'Семь печатей открыты. Продолжай исследование восьмого этажа.', canBegin: false };
    if (progress.defeated.includes('tide') && progress.defeated.includes('phoenix'))
        return { title: 'Глава I · Голос за печатью', text: 'Шесть печатей открыты. В рунах повторяется один и тот же знак. Я сверю его с записями гильдии. Седьмой этаж открыт.', canBegin: false };
    if (progress.defeated.includes('thorn') && progress.defeated.includes('ray'))
        return { title: 'Глава I · Перекрёсток стихий', text: 'Пятая печать раскрыта. Дозорные словно охраняют разные потоки магии. Исследуй шестой этаж.', canBegin: false };
    if (progress.defeated.includes('basalt'))
        return { title: 'Глава I · След древних печатей', text: 'Четыре печати раскрыты. Кто-то создал эти башни не просто ради испытаний. Пятый этаж открыт. Продолжай исследование, а я изучу найденные следы.', canBegin: false };
    if (progress.defeated.includes('wisp') && progress.defeated.includes('sentinel'))
        return { title: 'Глава I · Зов башни', text: 'Ты раскрыл первую печать. Руны реагируют на призванных зверей. Исследуй следующие этажи и не забывай готовить команду.', canBegin: false };
    if (questProgress('initiation', bag, progress) === 2)
        return { title: 'Пролог · Первый шаг', text: 'Ты победил первых двух зверей. Забери награду у Лиры, собери материалы и навести Эйру в городской кузнице. С готовой экипировкой тебе откроется башня.', canBegin: !bag.quests?.accepted.includes('initiation') };
    if (bag.quests?.accepted.includes('initiation'))
        return { title: 'Пролог · Первое испытание', text: 'Иди через северные ворота на Поляну пробуждения. Победи Мохового лиса и Пепельного волка. В таверне Миры можно восстановить силы. Возвращайся к Лире за наградой.', canBegin: false };
    return { title: 'Пролог · День призыва', text: 'Башни появились без предупреждения. Никто не знает, кто их построил. Но теперь у тебя есть первый зверь, Лазурный дух. Прими свой первый контракт, и я покажу тебе путь.', canBegin: true };
}
