import type { Beast, BeastId } from './battle.ts';
import type { TowerTrialId } from './towerTrials.ts';
export const ROLE_IDS = ['tank', 'berserker', 'assassin', 'mage', 'controller', 'support'] as const;
export type CombatRole = typeof ROLE_IDS[number];
// Integer increments per ten levels keep fractional growth deterministic.
export const ROLE_PROFILES = {
    tank: { name: 'Танк', description: 'Живучесть и броня; медленнее развивает атаку.', hp: 110, attack: 14, defense: 14 },
    berserker: { name: 'Берсерк', description: 'Сильные удары и запас здоровья; меньше брони.', hp: 90, attack: 24, defense: 8 },
    assassin: { name: 'Ассасин', description: 'Высокая скорость и атака; слабее броня.', hp: 80, attack: 23, defense: 7 },
    mage: { name: 'Маг', description: 'Высокий рост атаки; меньше защитных характеристик.', hp: 80, attack: 25, defense: 7 },
    controller: { name: 'Контроллер', description: 'Сбалансированный рост для управления темпом боя.', hp: 90, attack: 19, defense: 10 },
    support: { name: 'Поддержка', description: 'Устойчивость и выживание; меньший рост атаки.', hp: 100, attack: 15, defense: 12 },
} as const satisfies Record<CombatRole, {
    name: string;
    description: string;
    hp: number;
    attack: number;
    defense: number;
}>;
export const BEAST_ROLES = {
    aqua: 'support', moss: 'support', ember: 'berserker', wisp: 'mage', sentinel: 'tank', spark: 'assassin', stone: 'berserker', gale: 'assassin', fern: 'support', moon: 'assassin', obsidian: 'tank', storm: 'controller', frost: 'assassin', glacier: 'controller', cinder: 'mage', basalt: 'tank', thorn: 'support', ray: 'controller', tide: 'tank', phoenix: 'mage', quartz: 'tank', harpy: 'assassin', scarab: 'controller', leviathan: 'mage', eclipse: 'mage', iron: 'berserker', aether: 'mage', veilram: 'support', glintnewt: 'controller', chimeowl: 'mage', faultmole: 'berserker', dawnstag: 'support', sunjackal: 'assassin', reedserpent: 'assassin', mossstag: 'tank', stormlynx: 'assassin', frostgolem: 'tank', ashowl: 'assassin', runelynx: 'assassin', auroraowl: 'assassin', mistowl: 'assassin', amberlynx: 'assassin', stargolem: 'tank',
} as const satisfies Record<BeastId, CombatRole>;
export const TRIAL_ROLES = {
    'elite-grove': 'assassin', 'elite-ridge': 'tank', thornwarden: 'controller', 'echo-prism-warden': 'tank', 'echo-canal-warden': 'controller', 'echo-belfry-warden': 'mage', 'echo-strata-warden': 'tank', 'echo-cordis': 'controller', 'echo-garden-warden': 'support', 'echo-mirror-warden': 'controller', 'echo-resonator-warden': 'berserker', 'echo-silent-warden': 'mage', 'echo-noctyl': 'mage',
    'star-root': 'support', 'star-tide': 'tank', 'star-storm': 'controller', 'star-crystal': 'tank', 'star-eclipse': 'mage', 'star-flame': 'mage', 'star-iron': 'berserker', 'star-depth': 'mage', 'star-dawn': 'support', 'star-crown': 'mage',
} as const satisfies Record<TowerTrialId, CombatRole>;
export const beastRole = (id: BeastId): CombatRole => BEAST_ROLES[id];
export const combatRole = (beast: Pick<Beast, 'id' | 'trial'>): CombatRole => beast.trial ? TRIAL_ROLES[beast.trial] : BEAST_ROLES[beast.id as BeastId];
export const roleName = (beast: Pick<Beast, 'id' | 'trial'>) => ROLE_PROFILES[combatRole(beast)].name;
export function roleGrowth(id: BeastId, level: number) {
    const p = ROLE_PROFILES[beastRole(id)], steps = Math.max(0, level - 1);
    return { hp: Math.floor((steps * p.hp + 5) / 10), attack: Math.floor((steps * p.attack + 5) / 10), defense: Math.floor((steps * p.defense + 5) / 10) };
}
export function roleGrowthLabel(id: BeastId) {
    const p = ROLE_PROFILES[beastRole(id)];
    return `За 10 уровней: +${p.hp} HP · +${p.attack} АТК · +${p.defense} ЗАЩ`;
}
