import { starProgress } from './starTower.ts';
import { canVisitFloor, contiguousClears, floorIndex } from './towerRules.ts';
import type { TowerTrialDefinition } from './towerTrials.ts';
export const NOCTYL_TRIAL_ID = 'echo-noctyl';
export const ECHO_ZONES = ['echo1', 'echo2', 'echo3', 'echo4', 'echo5', 'echo6', 'echo7', 'echo8', 'echo9', 'echo10'] as const;
export type EchoZone = typeof ECHO_ZONES[number];
export const echoFloorNames = ['Вестибюль граней', 'Преломлённый канал', 'Звонница эха', 'Камнерезный ярус', 'Хор кристаллов', 'Сад фосфоресценции', 'Зеркальная галерея', 'Нижний резонатор', 'Зал безмолвия', 'Сердце кристального эха'] as const;
export const ECHO_TRIALS = [
    { id: 'echo-prism-warden', zone: 'echo1', kind: 'trial', name: 'Смотритель звучащих граней', enemy: 'veilram', x: -5, z: 1,
        hp: 318, attack: 56, defense: 29, level: 16, gold: 58, items: { prismChip: 2, echoReed: 1 },
        moves: { skill: { name: 'Блик в рогах', description: 'Удар и ослабление', power: 1.36, effect: 'weak', duration: 2 }, heavy: { name: 'Камертон корней', description: 'Раскалывает щит', power: 1.67, pierce: .22 }, ward: { name: 'Изумрудный венец', description: 'Щит на четверть HP', power: 0, shield: .25 } }, passive: { name: 'Отзвук рогов', description: 'Первый удар при 50% HP или ниже создаёт щит на 14% HP.' }, tactic: 'ward', reaction: 'shield' },
    { id: 'echo-canal-warden', zone: 'echo2', kind: 'trial', name: 'Преломитель канала', enemy: 'glintnewt', x: -5, z: 1,
        hp: 339, attack: 59, defense: 27, level: 17, gold: 64, items: { riverPearl: 1, veinOre: 2 },
        moves: { skill: { name: 'Струя преломлённой воды', description: 'Пробивает щит', power: 1.45, pierce: .30 }, heavy: { name: 'Обратное течение', description: 'Открывает слабое место', power: 1.72, effect: 'vulnerable', duration: 2 }, ward: { name: 'Водяное стекло', description: 'Щит 20%', power: 0, shield: .20 } }, passive: { name: 'Тихая глубина', description: 'Первый удар при 50% HP или ниже восстанавливает 10% HP.' }, tactic: 'skill', reaction: 'heal' },
    { id: 'echo-belfry-warden', zone: 'echo3', kind: 'trial', name: 'Сыч колокольни', enemy: 'chimeowl', x: -5, z: 1,
        hp: 350, attack: 62, defense: 29, level: 18, gold: 70, items: { echoAmber: 1, echoReed: 2 },
        moves: { skill: { name: 'Дрожь стекла', description: 'Делает цель уязвимой', power: 1.40, effect: 'vulnerable', duration: 1 }, heavy: { name: 'Громовые перезвоны', description: 'Мощный удар и ослабление', power: 1.80, effect: 'weak', duration: 2 }, ward: { name: 'Покой камертонов', description: 'Щит от 21% HP', power: 0, shield: .21 } }, passive: { name: 'Добавочная нота', description: 'После первого удара при 50% HP или ниже получает 1 энергию.' }, tactic: 'heavy', reaction: 'energy' },
    { id: 'echo-strata-warden', zone: 'echo4', kind: 'trial', name: 'Страж подвижного пласта', enemy: 'faultmole', x: -5, z: 1,
        hp: 370, attack: 65, defense: 33, level: 19, gold: 78, items: { veinOre: 3, echoAmber: 1 },
        moves: { skill: { name: 'Проводящая трещина', description: 'Прямой удар с пробитием', power: 1.40, pierce: .35 }, heavy: { name: 'Сдвиг жилы', description: 'Ослабление на два действия', power: 1.77, effect: 'weak', duration: 2 }, ward: { name: 'Стык плит', description: 'Барьер из сланца', power: 0, shield: .24 } }, passive: { name: 'Ломкая опора', description: 'После первого удара при 50% HP или ниже накладывает на атакующего уязвимость.' }, tactic: 'ward', reaction: 'vulnerable' },
    { id: 'echo-cordis', zone: 'echo5', kind: 'trial', name: 'Кордис, сердцевина хора', enemy: 'chimeowl', x: 18, z: -6,
        hp: 422, attack: 70, defense: 34, level: 20, gold: 155, items: { echoAmber: 3, prismChip: 4, riverPearl: 2 },
        moves: {
            skill: { name: 'Нисходящая терция', description: 'Удар и потеря энергии цели', power: 1.37, drain: 1 },
            heavy: { name: 'Распад аккорда', description: 'Дальний резонанс ослабляет цель', power: 1.68, effect: 'weak', duration: 2, pierce: .27 },
            ward: { name: 'Застывший хор', description: 'Создаёт щит на 24% HP', power: 0, shield: .24 },
        }, passive: { name: 'Ответ хора', description: 'При первом прямом ударе при 50% HP или ниже получает щит на 20% HP и отнимает у атакующего одну энергию.' }, tactic: 'chorus', reaction: 'chorus', art: 'cordis' },
    { id: 'echo-garden-warden', zone: 'echo6', kind: 'trial', name: 'Малахитовый садовник', enemy: 'veilram', x: -5, z: 1,
        hp: 397, attack: 71, defense: 32, level: 21, gold: 84, items: { echoReed: 4, prismChip: 2 },
        moves: { skill: { name: 'Люксы сферы', description: 'Затухающий удар и уязвимость', power: 1.44, effect: 'vulnerable', duration: 2 }, heavy: { name: 'Цветение малахита', description: 'Тяжёлый удар с пробитием щита', power: 1.75, pierce: .34 }, ward: { name: 'Садовый колпак', description: 'Щит на 24% HP', power: 0, shield: .24 } }, passive: { name: 'Новое цветение', description: 'Первый удар при 50% HP или ниже восстанавливает 10% HP.' }, tactic: 'ward', reaction: 'heal' },
    { id: 'echo-mirror-warden', zone: 'echo7', kind: 'trial', name: 'Отражение без имени', enemy: 'glintnewt', x: -5, z: 1,
        hp: 419, attack: 74, defense: 31, level: 22, gold: 91, items: { riverPearl: 2, prismChip: 3 },
        moves: { skill: { name: 'Стеклянный язык', description: 'Лишает единицы энергии', power: 1.39, drain: 1 }, heavy: { name: 'Перелом отражения', description: 'Мощный раскол щита', power: 1.81, pierce: .40 }, ward: { name: 'Встречный луч', description: 'Щит на 23% HP', power: 0, shield: .23 } }, passive: { name: 'Треснувшее зеркало', description: 'При первом ударе ниже 50% HP атакующий становится уязвим.' }, tactic: 'skill', reaction: 'vulnerable' },
    { id: 'echo-resonator-warden', zone: 'echo8', kind: 'trial', name: 'Глубинный настройщик', enemy: 'faultmole', x: -5, z: 1,
        hp: 442, attack: 76, defense: 37, level: 23, gold: 99, items: { veinOre: 4, echoAmber: 2 },
        moves: { skill: { name: 'Гул под плитами', description: 'Ослабляет цель на два действия', power: 1.30, effect: 'weak', duration: 2 }, heavy: { name: 'Нижняя октава', description: 'Громовой удар проникает через щит', power: 1.86, pierce: .37 }, ward: { name: 'Каменная решётка', description: 'Щит на 25% HP', power: 0, shield: .25 } }, passive: { name: 'Вторая октава', description: 'Первый удар при 50% HP или ниже возвращает 1 энергию.' }, tactic: 'heavy', reaction: 'energy' },
    { id: 'echo-silent-warden', zone: 'echo9', kind: 'trial', name: 'Беззвучный вестник', enemy: 'chimeowl', x: -5, z: 1,
        hp: 463, attack: 80, defense: 38, level: 24, gold: 110, items: { echoAmber: 3, veinOre: 3 },
        moves: { skill: { name: 'Пауза перед шёпотом', description: 'Удар с потерей единицы энергии', power: 1.45, drain: 1 }, heavy: { name: 'Удар тишины', description: 'Мощный пробивающий удар', power: 1.86, pierce: .34 }, ward: { name: 'Занавес тишины', description: 'Щит на 25% HP', power: 0, shield: .25 } }, passive: { name: 'Тихий заслон', description: 'При первом прямом ударе ниже 50% HP появляется щит на 14% HP.' }, tactic: 'ward', reaction: 'shield' },
    { id: NOCTYL_TRIAL_ID, zone: 'echo10', kind: 'trial', name: 'Ноктиль, дирижёр эха', enemy: 'glintnewt', x: 0, z: -5,
        hp: 532, attack: 85, defense: 41, level: 25, gold: 260, items: { echoAmber: 6, riverPearl: 4, rune: 5, prismChip: 6 },
        moves: {
            skill: { name: 'Дирижирование тишиной', description: 'Замораживает на одно действие', power: 1.34, effect: 'freeze', duration: 1 },
            heavy: { name: 'Контрапункт пустоты', description: 'Пробивает часть щита и лишает 2 энергии', power: 1.84, pierce: .45, drain: 2 },
            ward: { name: 'Обратная партитура', description: 'Восстанавливает 14% HP и даёт щит на 17%', power: 0, heal: .14, shield: .17 },
        }, passive: { name: 'Переворот партитуры', description: 'При первом прямом ударе ниже 50% HP восстанавливает 12% HP и 1 энергию, а атакующий становится уязвим.' }, tactic: 'noctyl', reaction: 'noctyl', art: 'noctyl' },
] as const satisfies readonly TowerTrialDefinition[];
export const echoFloor = (zone: string) => floorIndex(ECHO_ZONES, zone);
export const isEchoTower = (zone: string): zone is EchoZone => echoFloor(zone) > 0;
export const echoReleasedFloors = () => ECHO_TRIALS.length;
export type EchoProgress = {
    open: boolean;
    cleared: number;
    star?: {
        open: boolean;
        cleared: number;
    };
};
export const noEchoProgress: EchoProgress = { open: false, cleared: 0 };
export function echoProgress(quests: readonly string[] = [], claimed: readonly string[] = []): EchoProgress {
    const open = quests.includes('echoSurvey') && quests.includes('echoWatch');
    if (!open)
        return noEchoProgress;
    const cleared = contiguousClears(ECHO_TRIALS, trial => claimed.includes(trial.id));
    const star = starProgress(cleared, claimed);
    return { open, cleared, ...(star.open ? { star } : {}) };
}
export function canVisitEcho(zone: string, progress: EchoProgress): boolean {
    const n = echoFloor(zone);
    return canVisitFloor(n, echoReleasedFloors(), progress.open, progress.cleared);
}
