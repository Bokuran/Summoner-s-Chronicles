import { type EnemyId, type BeastId, type Battle, BEASTS } from "./battle.ts";
import { developmentCap, xpBetweenLevels, type TowerVictory } from './progression.ts';
import { beastLevelProgress } from './battle.ts';
import { VALLEY_XP } from "./valleyBeasts.ts";
import { type BeastTalents } from "./beastTalents.ts";
import { type BeastSkillMastery } from "./skillMastery.ts";
import { captureChance } from "./hunting.ts";
export const XP_REWARDS: Record<EnemyId, number> = { ...VALLEY_XP, moss: 40, ember: 60, wisp: 70, sentinel: 90, spark: 50, stone: 60, gale: 60, fern: 100, moon: 120, obsidian: 140, storm: 160, frost: 180, glacier: 200, cinder: 220, basalt: 240, thorn: 260, ray: 280, tide: 300, phoenix: 320, quartz: 340, harpy: 360, scarab: 380, leviathan: 400, eclipse: 420, iron: 440, aether: 800 };
export type Progress = {
    xp: number;
    cards: string[];
    defeated: string[];
    beastXp: Partial<Record<BeastId, number>>;
    towerVictories?: TowerVictory[];
    trainingXp?: Partial<Record<BeastId, number>>;
    xpAwards?: Partial<Record<EnemyId, number>>;
    beastTalents?: BeastTalents;
    beastSkillMastery?: BeastSkillMastery;
};
export function beastExperience(id: BeastId, xp: number | Progress): number { return typeof xp === 'number' ? xp : (xp.beastXp?.[id] ?? 0) + (xp.trainingXp?.[id] ?? 0); }
export const initialProgress: Progress = { xp: 0, cards: ['aqua'], defeated: [], beastXp: { aqua: 0 } };
export function captureResult(progress: Progress, b: Battle, roll = b.captureRoll ?? 1): 'owned' | 'captured' | 'missed' {
    if (b.enemy.trial)
        return 'missed';
    if (progress.cards.includes(b.enemy.id))
        return 'owned';
    return b.status === 'victory' && roll >= 0 && roll < captureChance(b.enemy.rarity) ? 'captured' : 'missed';
}
export function claimVictory(progress: Progress, b: Battle, roll = b.captureRoll ?? Math.random()): Progress {
    if (b.status !== 'victory')
        return progress;
    if (b.enemy.trial || progress.defeated.includes(b.enemy.id) && captureResult(progress, b, roll) !== 'captured')
        return progress;
    return victoryProgress(progress, b, roll, false);
}
// Collection rewards are single-claim. Training belongs to the completed encounter.
export function settleVictory(progress: Progress, b: Battle, roll = b.captureRoll ?? Math.random()): Progress {
    return b.status === 'victory' ? victoryProgress(progress, b, roll, true) : progress;
}
function victoryProgress(progress: Progress, b: Battle, roll: number, train: boolean): Progress {
    const boss = b.enemy.trial;
    if ((boss === 'echo-noctyl' || boss === 'star-crown') && !progress.towerVictories?.includes(boss)) {
        progress = { ...progress, towerVictories: [...(progress.towerVictories ?? []), boss] };
    }
    const first = !boss && !progress.defeated.includes(b.enemy.id), captured = captureResult(progress, b, roll) === 'captured';
    const reward = first ? XP_REWARDS[b.enemy.id as EnemyId] : 0;
    const beastXp = { ...progress.beastXp };
    const trainingXp = { ...progress.trainingXp };
    const deployed = [...new Set(b.deployed)].filter(id => progress.cards.includes(id));
    const cap = developmentCap(progress);
    for (const [index, id] of deployed.entries()) {
        const native = BEASTS[id].level;
        const available = Math.max(0, (native - 1) * 40 + xpBetweenLevels(native, cap) - beastExperience(id, progress));
        const firstShare = Math.min(available, Math.floor(reward / deployed.length) + Number(index < reward % deployed.length));
        if (firstShare)
            beastXp[id] = (beastXp[id] ?? 0) + firstShare;
        if (train && !first) {
            const level = beastLevelProgress(id, progress).level;
            const relative = Math.max(.06, Math.min(1.25, 1 - (level - b.enemy.level) / 14));
            const share = Math.floor((24 + b.enemy.level * 12) * (boss ? 1.65 : 1) * relative / deployed.length);
            const gain = Math.min(available, share);
            if (gain)
                trainingXp[id] = (trainingXp[id] ?? 0) + gain;
        }
    }
    const id = b.enemy.id as BeastId;
    if (captured)
        beastXp[id] = (BEASTS[id].level - 1) * 40;
    return { ...progress, ...(first && progress.xpAwards ? { xpAwards: { ...progress.xpAwards, [b.enemy.id]: reward } } : {}), beastXp, ...(Object.keys(trainingXp).length ? { trainingXp } : {}), xp: progress.xp + reward, cards: captured ? [...progress.cards, id] : progress.cards, defeated: first ? [...progress.defeated, id] : progress.defeated };
}
