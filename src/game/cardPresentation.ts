import { captureResult, claimVictory, scaledBeast, MOVES, PASSIVES, SKILL_COST, SKILL_COOLDOWN, actionCost, innateCooldown, type Battle, type BeastId, type Progress } from './battle.ts';
import { withGear, weaponSkill, type Loadout, type GearUpgrades } from './equipment.ts';
import { actionDetails, passiveDetails } from './skillDescriptions.ts';
import { rarityColor } from './rarity.ts';
// A single source of truth for both the collection and the reward reveal.
export function cardPresentation(id: BeastId, progress: Progress, gear: Loadout = {}, upgrades: GearUpgrades = {}) {
    const beast = withGear(scaledBeast(id, progress), gear, upgrades);
    const skills = (['skill', 'heavy', 'ward'] as const).map(key => {
        const details = actionDetails(id, key, gear, 0, false, { actor: beast });
        const lines = details.split('\n');
        const summary = lines.filter(line => /^(Базовый урон:|Щит:|Лечение:|Регенерация:)/.test(line)).map(line => line.split(' (до')[0].split(';')[0]).join(' · ') || lines[0];
        return { key, name: MOVES[id][key].name, details, summary, cost: actionCost(beast, key), cd: innateCooldown(beast, key) };
    });
    return { id, beast, color: rarityColor(beast.rarity), skills, passive: { name: PASSIVES[id].name, details: passiveDetails(id, beast) }, weapon: weaponSkill(gear) ? { name: weaponSkill(gear)!.name, details: actionDetails(id, 'weapon', gear, 0, false, { actor: beast }) } : null };
}
// Pure preview: no extra roll and no mutation or reward side effects.
export function pendingCard(progress: Progress, battle: Battle | null, animating: boolean): BeastId | null {
    return !animating && battle?.status === 'victory' && captureResult(progress, battle) === 'captured' ? battle.enemy.id as BeastId : null;
}
export function rewardCardPresentation(progress: Progress, battle: Battle) {
    const id = pendingCard(progress, battle, false);
    return id ? cardPresentation(id, claimVictory(progress, battle)) : null;
}
