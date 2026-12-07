import { STAR_TRIALS } from './starTower.ts';
import { ECHO_TRIALS } from './echoTower.ts';
import type { EnemyId } from './battle.ts';
import type { Effect, Innate } from './tactics.ts';
import type { ItemId } from './inventory.ts';
import type { Point, Zone } from './world.ts';
type TrialMove = {
    name: string;
    description: string;
    power: number;
    effect?: Effect;
    duration?: number;
    shield?: number;
    pierce?: number;
    drain?: number;
    heal?: number;
};
export type TowerTrialDefinition = Point & {
    id: string;
    zone: Zone;
    kind: 'trial';
    name: string;
    enemy: EnemyId;
    hp: number;
    attack: number;
    defense: number;
    level: number;
    gold: number;
    items: Partial<Record<ItemId, number>>;
    moves: Record<Innate, TrialMove>;
    passive: {
        name: string;
        description: string;
    };
    tactic?: Innate | 'chorus' | 'noctyl';
    reaction?: 'shield' | 'heal' | 'energy' | 'vulnerable' | 'chorus' | 'noctyl';
    art?: 'cordis' | 'noctyl' | 'sideris' | 'solaris' | 'cryoguard';
};
export const TOWER_TRIALS = [{
        id: 'thornwarden', zone: 'tower5', kind: 'trial', name: 'Коронник, страж терновой печати', enemy: 'thorn', x: 18, z: -6,
        hp: 302, attack: 52, defense: 26, level: 15, gold: 95, items: { mossEssence: 2, rune: 3 },
        moves: {
            skill: { name: 'Терновые оковы', description: 'Удар и ослабление на два действия', power: 1.48, effect: 'weak', duration: 2 },
            heavy: { name: 'Разлом живой изгороди', description: 'Мощный удар и кровотечение', power: 1.78, effect: 'bleed', duration: 2, pierce: .25 },
            ward: { name: 'Трон из корней', description: 'Щит на 20% максимального здоровья', power: 0, shield: .20 },
        },
        passive: { name: 'Последний венец', description: 'Один раз за бой после прямого попадания при 45% HP или меньше получает щит на 18% максимального HP и ослабляет атакующего на одно действие.' },
    }, ...ECHO_TRIALS, ...STAR_TRIALS,
    { id: 'elite-grove', zone: 'grove', kind: 'trial', name: 'Соларис, хранитель рощи', enemy: 'stormlynx', x: -5, z: 0, hp: 560, attack: 93, defense: 36, level: 34, gold: 190, items: { rune: 2, fireEssence: 3 },
        moves: { skill: { name: 'Грозовая метка', description: 'Удар и уязвимость на два раунда', power: 1.45, effect: 'vulnerable', duration: 2 }, heavy: { name: 'Разряд короны', description: 'Удар, пробивает 25% щита', power: 1.75, pierce: .25 }, ward: { name: 'Грозовой покров', description: 'Щит на 20% HP', power: 0, shield: .20 } }, passive: { name: 'Последняя искра', description: 'При первом пережитом ударе при 50% HP или ниже накладывает уязвимость на атакующего на одно действие.' }, tactic: 'skill', reaction: 'vulnerable', art: 'solaris' },
    { id: 'elite-ridge', zone: 'ridge', kind: 'trial', name: 'Криостраж, хранитель кряжа', enemy: 'frostgolem', x: 10, z: -10, hp: 690, attack: 88, defense: 49, level: 35, gold: 220, items: { prismChip: 4, veinOre: 3 },
        moves: { skill: { name: 'Ледяная хватка', description: 'Удар и заморозка на одно действие', power: 1.38, effect: 'freeze', duration: 1 }, heavy: { name: 'Обвал ледника', description: 'Мощный удар', power: 1.82 }, ward: { name: 'Кристальный бастион', description: 'Щит на 24% HP', power: 0, shield: .24 } }, passive: { name: 'Вечная мерзлота', description: 'При первом пережитом ударе при 50% HP или ниже получает щит на 14% HP.' }, tactic: 'ward', reaction: 'shield', art: 'cryoguard' },
] as const satisfies readonly TowerTrialDefinition[];
export type TowerTrial = typeof TOWER_TRIALS[number];
export type TowerTrialId = TowerTrial['id'];
export const towerTrial = (id: unknown): TowerTrial | undefined => TOWER_TRIALS.find(trial => trial.id === id);
