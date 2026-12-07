import { COMBO_MARKS, MARK_NAMES, type ComboMark, type Reaction } from './combatCombos.ts';
import type { BeastId, Action } from './battle.ts';
export type Innate = 'skill' | 'heavy' | 'ward';
export type Effect = 'burn' | 'bleed' | 'regen' | 'weak' | 'vulnerable' | 'freeze';
export type Trait = {
    name: string;
    description: string;
};
export const PASSIVES: Record<BeastId, Trait> = {
    sunjackal: { name: 'Жар пустыни', description: 'Первый прямой удар по горящей цели усиливается на 15% (один раз за бой).' },
    reedserpent: { name: 'Течение камышей', description: 'Первый прямой удар по замедленной цели усиливается на 15% (один раз за бой).' },
    mossstag: { name: 'Зелёное сердце', description: 'При первом разрушении своего щита прямым ударом получает 1 энергию, если выжил (один раз за бой).' },
    stormlynx: { name: 'Искра грозы', description: 'Первый прямой удар по уязвимой цели усиливается на 15% (один раз за бой).' },
    frostgolem: { name: 'Ледяное ядро', description: 'При первом разрушении своего щита прямым ударом получает 1 энергию, если выжил (один раз за бой).' },
    ashowl: { name: 'Пепельная засада', description: 'Первый прямой удар по горящей цели усиливается на 15% (один раз за бой).' },
    runelynx: { name: 'Рунная охота', description: 'Первый прямой удар по ослабленной цели усиливается на 15% (один раз за бой).' },
    auroraowl: { name: 'Полярный свет', description: 'Первый прямой удар по уязвимой цели усиливается на 15% (один раз за бой).' },
    mistowl: { name: 'Тихая засада', description: 'Первый прямой удар по замедленной цели усиливается на 15% (один раз за бой).' },
    amberlynx: { name: 'Янтарная охота', description: 'Первый прямой удар по горящей цели усиливается на 20% (один раз за бой).' },
    stargolem: { name: 'Звёздное ядро', description: 'При первом разрушении своего щита прямым ударом получает 1 энергию, если выжил (один раз за бой).' },
    dawnstag: { name: 'Искра возвращения', description: 'Один раз за командный бой при использовании Света зари воскрешает напарника, поверженного в этом бою, с 30% максимального HP. Воскрешённый начинает без энергии и действует со следующего раунда.' },
    veilram: { name: 'Роса под шерстью', description: 'Один раз за бой после прямого удара, оставившего HP ≤50%, восстанавливает 8% HP, если выжил.' },
    glintnewt: { name: 'Прозрачное дыхание', description: 'Первое применение Бугорка тихой воды при ослаблении или уязвимости восстанавливает 1 энергию после очищения.' },
    chimeowl: { name: 'Подхват тона', description: 'Первый врождённый навык, нанесший урон по HP и израсходовавший всю энергию, возвращает 1 энергию.' },
    faultmole: { name: 'Рикошет пласта', description: 'Первый прямой удар по HP после подготовки контратаки ослабляет атакующего на одно действие, если крот выжил.' },
    aqua: { name: 'Живой источник', description: 'Каждый третий врождённый навык лечит 8% максимального HP.' },
    moss: { name: 'Прорастание', description: 'Первый Лиственный покров за бой даёт регенерацию на 2 собственных хода.' },
    ember: { name: 'Последняя искра', description: 'При HP ≤30% следующий удар усилен на 40%, один раз за бой.' },
    wisp: { name: 'Рунная цепь', description: 'Три разных врождённых навыка вызывают взрыв (50% АТК).' },
    sentinel: { name: 'Преломление', description: 'Отражает 30% урона, поглощённого щитом, если выжил.' },
    spark: { name: 'Перегрузка', description: 'Три заряда вызывают разряд (60% АТК). Навыки и прямые попадания по вражескому щиту дают заряд.' },
    stone: { name: 'Каменное ядро', description: 'При HP ≤50% после прямого попадания готовит ярость: +30% следующего удара, один раз за бой.' },
    gale: { name: 'Попутный ветер', description: 'В новом отряде: после первого подходящего действия даёт 1 энергию живому напарнику (или себе, если один), до 4, один раз за бой. В старом бою действует при добровольной смене.' },
    fern: { name: 'Живые корни', description: 'После Покрова папоротника ослабляет следующего прямого атакующего на 2 хода.' },
    moon: { name: 'Лунный резонанс', description: 'При HP ≤50% лечится на 20% прямого урона по HP.' },
    obsidian: { name: 'Чёрное зеркало', description: 'После Чёрного щита контратакует на 35% АТК, если выжил.' },
    storm: { name: 'Разряд нервов', description: 'Каждый третий врождённый удар отнимает 1 энергию у врага.' },
    frost: { name: 'Обморожение', description: 'Два последовательных врождённых попадания замораживают на 1 действие.' },
    glacier: { name: 'Северное крыло', description: 'В новом отряде: после первого действия ускоряет живого напарника (или себя, если один) на 20% на 2 следующих раунда, один раз за бой. В старом бою действует при добровольной смене.' },
    cinder: { name: 'Расплавленная кровь', description: 'После прямого попадания, если выжил, поджигает атакующего на 2 хода.' },
    thorn: { name: 'Терновый пир', description: 'Прямой урон по ослабленному врагу лечит на 25% фактического урона по HP.' },
    ray: { name: 'Грозовой резерв', description: 'Первая обычная атака при запасе не более 1 энергии восстанавливает дополнительную единицу энергии (до 4).' },
    tide: { name: 'Панцирь прилива', description: 'При первом разрушении щита прямой атакой получает регенерацию на 2 собственных хода, если выжил.' },
    phoenix: { name: 'Очищающий огонь', description: 'Огненное омовение снимает горение и кровотечение и лечит 12% HP, если снят хотя бы один эффект.' },
    quartz: { name: 'Кварцевый отзвук', description: 'После трёх прямых попаданий по нему усиливает следующий атакующий навык на 25%; затем начинает копить заново.' },
    harpy: { name: 'Запах крови', description: 'Прямое попадание по кровоточащему врагу вызывает дополнительный удар 25% АТК.' },
    scarab: { name: 'Аварийный заряд', description: 'При потере HP от прямого удара с нулевой энергией восстанавливает 1 энергию один раз за бой.' },
    eclipse: { name: 'Печать затмения', description: 'При успешном поглощении метки тьмы возвращает 1 энергию (не больше 1 дополнительной энергии за раунд).' },
    aether: { name: 'Пробуждение печати', description: 'При первом прямом попадании, оставившем HP ≤50%, снимает горение, кровотечение, ослабление и уязвимость и готовит ярость +20%, если выжил.' },
    iron: { name: 'Железный отпор', description: 'После первого прямого попадания, оставившего HP ≤35%, получает +20% прямого урона до конца боя, если выжил.' },
    leviathan: { name: 'Глубинное дыхание', description: 'Бездна при HP ≤50% лечит 18% HP один раз за бой.' },
    basalt: { name: 'Древняя чешуя', description: 'Один раз за бой переживает смертельный удар с 1 HP.' },
};
export type Move = {
    name: string;
    description: string;
    power: number;
    effect?: Effect;
    duration?: number;
    shield?: number;
    heal?: number;
    pierce?: number;
    drain?: number;
    charge?: number;
    guard?: boolean;
    haste?: number;
    slow?: number;
    rage?: number;
    counter?: number;
    cleanse?: boolean;
    execute?: number;
    exploit?: 'bleed' | 'weak' | 'vulnerable' | 'slow';
    bonus?: number;
    mark?: ComboMark;
    reaction?: Reaction;
};
const m = (name: string, description: string, power: number, extra: Partial<Move> = {}): Move => ({ name, description, power, ...extra });
// Durations count the recipient's own turns; shield is a single non-stacking pool.
export const MOVES: Record<BeastId, Record<Innate, Move>> = {
    sunjackal: { skill: m('Солнечный укус', 'Удар и горение', 1.35, { effect: 'burn', duration: 2 }), heavy: m('Песчаная погоня', 'Сильный удар и уязвимость', 1.85, { effect: 'vulnerable', duration: 2 }), ward: m('Лучевой шаг', 'Лечение и ускорение', 0, { heal: .10, haste: 2 }) },
    reedserpent: { skill: m('Водяная петля', 'Удар и замедление', 1.35, { slow: 2 }), heavy: m('Речной надрез', 'Сильный удар и уязвимость', 1.85, { effect: 'vulnerable', duration: 2 }), ward: m('Прилив сил', 'Лечение и ускорение', 0, { heal: .10, haste: 2 }) },
    mossstag: { skill: m('Корневой удар', 'Удар, пробивает 25% щита и замедляет', 1.35, { pierce: .25, slow: 2 }), heavy: m('Лесной обвал', 'Удар и ослабление', 1.75, { effect: 'weak', duration: 2 }), ward: m('Кора древних', 'Щит 24% HP', 0, { shield: .24 }) },
    stormlynx: { skill: m('Грозовой коготь', 'Удар и уязвимость', 1.35, { effect: 'vulnerable', duration: 2 }), heavy: m('Молниеносная охота', 'Сильный удар и уязвимость', 1.85, { effect: 'vulnerable', duration: 2 }), ward: m('Шаг молнии', 'Лечение и ускорение', 0, { heal: .10, haste: 2 }) },
    frostgolem: { skill: m('Ледяной кулак', 'Удар, пробивает 25% щита и замедляет', 1.35, { pierce: .25, slow: 2 }), heavy: m('Обрушение льда', 'Удар и ослабление', 1.75, { effect: 'weak', duration: 2 }), ward: m('Панцирь инея', 'Щит 24% HP', 0, { shield: .24 }) },
    ashowl: { skill: m('Пепельный вихрь', 'Удар и горение', 1.35, { effect: 'burn', duration: 2 }), heavy: m('Огненное перо', 'Сильный удар и уязвимость', 1.85, { effect: 'vulnerable', duration: 2 }), ward: m('Тепло углей', 'Лечение и ускорение', 0, { heal: .10, haste: 2 }) },
    runelynx: { skill: m('Рунный коготь', 'Удар и ослабление', 1.35, { effect: 'weak', duration: 2 }), heavy: m('Каменный выпад', 'Сильный удар и уязвимость', 1.85, { effect: 'vulnerable', duration: 2 }), ward: m('Рунный шаг', 'Лечение и ускорение', 0, { heal: .10, haste: 2 }) },
    auroraowl: { skill: m('Полярный вихрь', 'Удар и уязвимость', 1.35, { effect: 'vulnerable', duration: 2 }), heavy: m('Северный разрез', 'Сильный удар и уязвимость', 1.85, { effect: 'vulnerable', duration: 2 }), ward: m('Сияние крыльев', 'Лечение и ускорение', 0, { heal: .10, haste: 2 }) },
    mistowl: { skill: m('Туманный вихрь', 'Удар и замедление', 1.4, { slow: 2 }), heavy: m('Разрез облаков', 'Удар и уязвимость', 1.8, { effect: 'vulnerable', duration: 2 }), ward: m('Перья мглы', 'Лечение и ускорение', 0, { heal: .10, haste: 2 }) },
    amberlynx: { skill: m('Янтарная царапина', 'Удар и горение', 1.4, { effect: 'burn', duration: 2, reaction: 'ignite' }), heavy: m('Золотая охота', '+25% урона при HP цели ≤30%, реакция воспламенения', 1.8, { execute: .25, reaction: 'ignite' }), ward: m('Искрящийся шаг', 'Быстрый удар и ускорение', .65, { haste: 2 }) },
    stargolem: { skill: m('Кристальный кулак', 'Удар, пробивает 30% щита и замедляет', 1.35, { pierce: .30, slow: 2 }), heavy: m('Звёздный обвал', 'Удар и ослабление, реакция раскола', 1.75, { effect: 'weak', duration: 2, reaction: 'shatter' }), ward: m('Панцирь созвездий', 'Щит 23% HP', 0, { shield: .23 }) },
    dawnstag: { skill: m('Золотой импульс', 'Удар, терновая метка и лечение', 1.35, { mark: 'thornMark', heal: .08 }), heavy: m('Сияние рощи', 'Удар и ослабление', 1.7, { effect: 'weak', duration: 2 }), ward: m('Свет зари', 'Лечение, очищение и однократное воскрешение через пассивку', 0, { heal: .12, cleanse: true }) },
    veilram: { skill: m('Лоза граней', 'Удар и ослабление', 1.30, { effect: 'weak', duration: 1, mark: 'thornMark' }), heavy: m('Осыпь ростков', 'Удар и регенерация', 1.70, { effect: 'regen', duration: 2 }), ward: m('Подлесок', 'Лечение и очищение', 0, { heal: .10, cleanse: true }) },
    glintnewt: { skill: m('Гребень преломления', 'Удар, пробивает четверть щита', 1.45, { pierce: .25, mark: 'wet' }), heavy: m('Речное зеркало', 'Удар и уязвимость', 1.65, { effect: 'vulnerable', duration: 1 }), ward: m('Бугорок тихой воды', 'Удар и замедление', .75, { slow: 2, cleanse: true }) },
    chimeowl: { skill: m('Нота разряда', 'Удар, отнимает 1 энергию', 1.40, { drain: 1, reaction: 'overload' }), heavy: m('Резонансный круг', 'Удар и уязвимость', 1.85, { effect: 'vulnerable', duration: 2, reaction: 'overload' }), ward: m('Птица внутри эха', 'Удар и уязвимость', .65, { effect: 'vulnerable', duration: 2 }) },
    faultmole: { skill: m('Резец разлома', 'Удар, пробивает 35% щита', 1.45, { pierce: .35 }), heavy: m('Подземный толчок', 'Удар и ослабление', 1.85, { effect: 'weak', duration: 2, reaction: 'shatter' }), ward: m('Упор пласта', 'Контратака на 45% АТК', 0, { counter: .45 }) },
    aqua: { skill: m('Лазурная волна', 'Стихийный удар', 1.65, { mark: 'wet' }), heavy: m('Прилив', 'Удар + регенерация', 1.85, { effect: 'regen', duration: 2 }), ward: m('Водный покров', 'Удар, очищение и лечение 10% HP', .9, { heal: .10, cleanse: true }) },
    moss: { skill: m('Лесной импульс', 'Удар + регенерация', 1.3, { effect: 'regen', duration: 2 }), heavy: m('Дикие корни', 'Удар + ослабление', 1.8, { effect: 'weak', duration: 2, mark: 'thornMark' }), ward: m('Лиственный покров', 'Удар и лечение 10% HP', .65, { heal: .10 }) },
    ember: { skill: m('Пламенный клык', 'Удар + горение', 1.35, { effect: 'burn', duration: 2, reaction: 'ignite' }), heavy: m('Огненный шторм', 'Мощный удар + горение', 1.9, { effect: 'burn', duration: 3, reaction: 'ignite' }), ward: m('Жаркий покров', 'Ярость: +30% следующего удара', 0, { rage: .30 }) },
    wisp: { skill: m('Рунная печать', 'Удар + уязвимость', 1.4, { effect: 'vulnerable', duration: 2, reaction: 'ignite' }), heavy: m('Взрыв печати', 'Мощный удар', 2.1, { reaction: 'ignite' }), ward: m('Рунная завеса', 'Удар и подготовка рун', .85, { effect: 'weak', duration: 1 }) },
    sentinel: { skill: m('Кристальный луч', 'Удар и уязвимость', 1.3, { effect: 'vulnerable', duration: 1 }), heavy: m('Кристальный прилив', 'Удар и ослабление', 1.8, { effect: 'weak', duration: 2 }), ward: m('Гранёный щит', 'Щит 25% HP', 0, { shield: .25 }) },
    spark: { skill: m('Грозовой разряд', 'Удар + заряд', 1.55, { reaction: 'overload' }), heavy: m('Громовой раскат', 'Удар, +15% силы за заряд', 1.9, { reaction: 'overload' }), ward: m('Статический импульс', 'Быстрый удар и ускорение', .85, { haste: 2 }) },
    stone: { skill: m('Каменный кулак', 'Удар, пробивает 50% щита', 1.55, { pierce: .5 }), heavy: m('Обвал', 'Удар +25% по ослабленной цели', 1.8, { exploit: 'weak', bonus: .25, reaction: 'shatter' }), ward: m('Каменный вызов', 'Контратака на 45% АТК', 0, { counter: .45 }) },
    gale: { skill: m('Режущий вихрь', 'Удар + кровотечение', 1.35, { effect: 'bleed', duration: 3 }), heavy: m('Ураган', 'Удар + ослабление', 1.85, { effect: 'weak', duration: 2, reaction: 'rend' }), ward: m('Ветряная завеса', 'Быстрый удар и ускорение', .8, { haste: 2 }) },
    fern: { skill: m('Шипастая лоза', 'Удар + кровотечение', 1.35, { effect: 'bleed', duration: 3, mark: 'thornMark' }), heavy: m('Захват корнями', 'Удар + ослабление', 1.7, { effect: 'weak', duration: 3 }), ward: m('Покров папоротника', 'Регенерация и живые корни', 0, { effect: 'regen', duration: 2 }) },
    moon: { skill: m('Лунный клык', 'Удар + кровотечение', 1.45, { effect: 'bleed', duration: 3 }), heavy: m('Лунный импульс', 'Удар и лечение, +35% урона при HP цели ≤30%', 1.65, { heal: .1, execute: .35, reaction: 'rend' }), ward: m('Серебряный шаг', 'Ускорение и подготовка удара', 0, { haste: 2, rage: .20 }) },
    obsidian: { skill: m('Чёрный осколок', 'Удар, пробивает 50% щита', 1.55, { pierce: .5 }), heavy: m('Обсидиановый обвал', 'Удар + уязвимость', 1.8, { effect: 'vulnerable', duration: 3 }), ward: m('Чёрный щит', 'Щит 24% HP', 0, { shield: .24 }) },
    storm: { skill: m('Разряд василиска', 'Удар, −1 энергия врага', 1.35, { drain: 1, reaction: 'overload' }), heavy: m('Грозовой каскад', 'Удар + ослабление', 1.9, { effect: 'weak', duration: 2, reaction: 'overload' }), ward: m('Буревой импульс', 'Удар и замедление', .8, { slow: 2 }) },
    frost: { skill: m('Ледяной коготь', 'Удар + обморожение', 1.5, { mark: 'chill' }), heavy: m('Ледяной обвал', 'Удар + обморожение', 1.95, { mark: 'chill' }), ward: m('Морозная завеса', 'Удар и замедление', .75, { slow: 2 }) },
    glacier: { skill: m('Северный порыв', 'Удар + ослабление', 1.4, { effect: 'weak', duration: 2, mark: 'chill' }), heavy: m('Снежная буря', 'Удар + заморозка', 1.65, { effect: 'freeze', duration: 1, mark: 'chill' }), ward: m('Северный холод', 'Ослабление и замедление', 0, { effect: 'weak', duration: 2, slow: 2 }) },
    cinder: { skill: m('Магмовый плевок', 'Удар + горение', 1.4, { effect: 'burn', duration: 2, reaction: 'ignite' }), heavy: m('Лавовый выброс', 'Удар + горение', 1.85, { effect: 'burn', duration: 3, reaction: 'ignite' }), ward: m('Пламенный поток', 'Удар и горение', .65, { effect: 'burn', duration: 2 }) },
    thorn: { skill: m('Терновый выпад', 'Удар + ослабление', 1.45, { effect: 'weak', duration: 2, mark: 'thornMark' }), heavy: m('Рогатая буря', 'Удар + кровотечение', 1.85, { effect: 'bleed', duration: 3 }), ward: m('Лесная корона', 'Лечение и очищение', 0, { heal: .10, cleanse: true }) },
    ray: { skill: m('Дуговой импульс', 'Удар + отнимает 1 энергию', 1.4, { drain: 1, reaction: 'overload' }), heavy: m('Небесный разлом', 'Удар + уязвимость', 1.85, { effect: 'vulnerable', duration: 2, reaction: 'overload' }), ward: m('Грозовая завеса', 'Удар и замедление', .75, { slow: 2 }) },
    tide: { skill: m('Прибой панциря', 'Удар, пробивает 45% щита', 1.5, { pierce: .45, mark: 'wet' }), heavy: m('Глубинный вал', 'Удар + ослабление', 1.8, { effect: 'weak', duration: 2 }), ward: m('Океанская крепость', 'Щит 25% HP', 0, { shield: .25 }) },
    phoenix: { skill: m('Искры возрождения', 'Удар + горение', 1.4, { effect: 'burn', duration: 2, reaction: 'ignite' }), heavy: m('Солнечное перо', 'Удар + уязвимость', 1.95, { effect: 'vulnerable', duration: 2, reaction: 'ignite' }), ward: m('Огненное омовение', 'Лечение 8% HP, очищение пассивкой', 0, { heal: .08 }) },
    quartz: { skill: m('Кварцевый таран', 'Пробивает 50% щита и замедляет', 1.6, { pierce: .5, slow: 2 }), heavy: m('Разлом кристалла', 'Удар +25% по замедленной цели', 1.9, { exploit: 'slow', bonus: .25, reaction: 'shatter' }), ward: m('Кварцевая броня', 'Щит 25% HP', 0, { shield: .25 }) },
    harpy: { skill: m('Когти шторма', 'Удар + кровотечение', 1.45, { effect: 'bleed', duration: 3 }), heavy: m('Рваный вихрь', 'Рваная рана: +30% по кровоточащей цели, расходует кровотечение', 2.05, { reaction: 'rend' }), ward: m('Взмах крыла', 'Быстрый удар, добивание или рваная рана', .9, { execute: .35, reaction: 'rend' }) },
    scarab: { skill: m('Искровой рог', 'Удар + отнимает 1 энергию', 1.45, { drain: 1, reaction: 'overload' }), heavy: m('Электрическая дуга', 'Удар + ослабление', 1.85, { effect: 'weak', duration: 2, reaction: 'overload' }), ward: m('Зарядный импульс', 'Удар и истощение', .65, { drain: 1 }) },
    eclipse: { skill: m('Коготь сумерек', 'Удар + уязвимость', 1.45, { effect: 'vulnerable', duration: 2, mark: 'darkMark' }), heavy: m('Затмение', 'Поглощение метки тьмы: +40% прямого урона', 1.85, { reaction: 'eclipse' }), ward: m('Покров тени', 'Ослабление и замедление', 0, { effect: 'weak', duration: 2, slow: 2, mark: 'darkMark' }) },
    aether: { skill: m('Копьё эфира', 'Удар, пробивает 60% щита', 1.55, { pierce: .6 }), heavy: m('Разлом небес', 'Мощный удар + уязвимость', 2.05, { effect: 'vulnerable', duration: 2 }), ward: m('Корона печатей', 'Уязвимость и подготовка удара', 0, { effect: 'vulnerable', duration: 2, rage: .20 }) },
    iron: { skill: m('Стальной рог', 'Пробивает 50% щита и накладывает кровотечение', 1.5, { pierce: .5, effect: 'bleed', duration: 3 }), heavy: m('Удар наковальни', 'Рваная рана: +30% по кровоточащей цели, расходует кровотечение', 1.9, { reaction: 'rend' }), ward: m('Железная ярость', 'Ярость: +30% следующего удара', 0, { rage: .30 }) },
    leviathan: { skill: m('Водоворот', 'Удар + ослабление', 1.45, { effect: 'weak', duration: 2, mark: 'wet' }), heavy: m('Давление глубин', 'Удар, пробивает 40% щита', 1.95, { pierce: .4 }), ward: m('Бездна', 'Замедление и истощение', 0, { slow: 2, drain: 1 }) },
    basalt: { skill: m('Базальтовый клык', 'Удар, пробивает 70% щита', 1.6, { pierce: .7 }), heavy: m('Базальтовый обвал', 'Удар + уязвимость', 1.95, { effect: 'vulnerable', duration: 2, reaction: 'shatter' }), ward: m('Каменная крепость', 'Щит 25% HP', 0, { shield: .25 }) },
};
export type CombatState = {
    wet?: number;
    chill?: number;
    thornMark?: number;
    darkMark?: number;
    shield: number;
    shieldRounds?: number;
    haste?: number;
    slow?: number;
    rage?: number;
    rageRounds?: number;
    counter?: number;
    counterRounds?: number;
    shieldLock?: number;
    burn: number;
    bleed: number;
    regen: number;
    weak: number;
    vulnerable: number;
    freeze: number;
    freezeLock: number;
    charge: number;
    count: number;
    mask: number;
    used: boolean;
    ready: boolean;
    guarded: boolean;
};
export type Tactics = {
    allies: Partial<Record<BeastId, CombatState>>;
    enemy: CombatState;
    enemyEnergy: number;
    enemyCd: Partial<Record<Innate, number>>;
};
export const emptyCombat = (): CombatState => ({ shield: 0, burn: 0, bleed: 0, regen: 0, weak: 0, vulnerable: 0, freeze: 0, freezeLock: 0, charge: 0, count: 0, mask: 0, used: false, ready: false, guarded: false });
export const isInnate = (a: Action): a is Innate => a === 'skill' || a === 'heavy' || a === 'ward';
export const combatLabels = (s?: CombatState): string[] => s ? [s.shield ? `Щит ${s.shield}${s.shieldRounds ? ` · ${s.shieldRounds} р.` : ""}` : '', s.burn ? `Горение ${s.burn}` : '', s.bleed ? `Кровотечение ${s.bleed}` : '', s.regen ? `Регенерация ${s.regen}` : '', s.weak ? `Ослабление ${s.weak}` : '', s.vulnerable ? `Уязвимость ${s.vulnerable}` : '', s.freeze ? 'Заморозка' : '', s.freezeLock ? `Иммунитет ${s.freezeLock}` : '', s.charge ? `Заряды ${s.charge}/3` : '', s.count ? `Серия ${s.count}` : '', s.mask ? `Руны ${[1, 2, 4].filter(x => s.mask & x).length}/3` : '', s.haste ? `Ускорение ${s.haste}` : '', s.slow ? `Замедление ${s.slow}` : '', s.rage ? `Ярость +${s.rage}%` : '', s.counter ? 'Контратака' : '', s.ready ? 'Пассивка готова' : '', s.guarded ? 'Защита 55%' : '', s.used ? 'Однократная пассивка использована' : '', ...COMBO_MARKS.map(mark => s[mark] ? `${MARK_NAMES[mark]} ${Math.min(3, s[mark]!)}` : '')].filter(Boolean) : [];
export function validCombat(raw: unknown, maxHp: number, mastery = false): raw is CombatState {
    if (!raw || typeof raw !== 'object' || Array.isArray(raw))
        return false;
    const s = raw as Record<string, unknown>, limits = { shield: maxHp, burn: 3, bleed: 3, regen: mastery ? 3 : 2, weak: 3, vulnerable: 3, freeze: 1, freezeLock: 3, charge: 2, count: 2, mask: 7 };
    return Object.keys(s).every(k => k in limits || ['used', 'ready', 'guarded', 'shieldRounds', 'shieldLock', 'haste', 'slow', 'rage', 'rageRounds', 'counter', 'counterRounds', ...COMBO_MARKS].includes(k as ComboMark)) && ['shieldRounds', 'shieldLock'].every(k => s[k] === undefined || (Number.isInteger(s[k]) && Number(s[k]) >= 0 && Number(s[k]) <= (k === 'shieldRounds' ? 2 : 5))) && Object.entries({ haste: 2, slow: 2, rage: mastery ? 35 : 30, rageRounds: 2, counter: mastery ? 55 : 45, counterRounds: 1 }).every(([k, max]) => s[k] === undefined || (Number.isInteger(s[k]) && Number(s[k]) > 0 && Number(s[k]) <= max)) && COMBO_MARKS.every(k => s[k] === undefined || (Number.isInteger(s[k]) && Number(s[k]) >= 1 && Number(s[k]) <= 3)) && !!s.rage === !!s.rageRounds && !!s.counter === !!s.counterRounds && Object.entries(limits).every(([k, max]) => typeof s[k] === 'number' && Number.isInteger(s[k]) && Number(s[k]) >= 0 && Number(s[k]) <= max) && typeof s.used === 'boolean' && typeof s.ready === 'boolean' && typeof s.guarded === 'boolean';
}
