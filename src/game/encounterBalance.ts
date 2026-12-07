import type { Battle, Beast } from './battle.ts';
import { bossKind } from './bossMechanics.ts';
// Encounter-only adjustment: never modify collectible statistics or rewards.
export function duoEnemyStats(beast: Beast): Beast {
    const kind = bossKind(beast);
    let hp = 1.7, attack = 1.4;
    if (kind) {
        hp = kind === 'noctyl' ? 2.25 : kind === 'thorn' ? 2.5 : 2.4;
        attack = kind === 'noctyl' ? 1.35 : 1.5;
    }
    else if (!beast.trial && beast.level <= 4) {
        hp = 1.18;
        attack = 1.05;
    }
    else if (!beast.trial && beast.level <= 9) {
        hp = 1.55;
        attack = 1.25;
    }
    // Later ordinary encounters punish an unguarded party; retain their original HP budget.
    if (!kind && !beast.trial && beast.level >= 15)
        attack = 1.53;
    if (!beast.trial && ['fern', 'moon', 'glacier', 'cinder'].includes(beast.id))
        attack = 1.15;
    return { ...beast, hp: Math.round(beast.hp * hp), attack: Math.round(beast.attack * attack) };
}
// Freeze the difficulty at encounter entry. A casualty must not reset or rescale the opponent.
export function balanceDuoEncounter(b: Battle): Battle {
    if (!b.duo || b.encounterBalance || b.turn !== 1 || b.status !== 'active' || b.enemyHp !== b.enemy.hp || b.team.filter(f => f.hp > 0).length !== 2)
        return b;
    const enemy = duoEnemyStats(b.enemy);
    return { ...b, enemy, enemyHp: enemy.hp, encounterBalance: 28 };
}
