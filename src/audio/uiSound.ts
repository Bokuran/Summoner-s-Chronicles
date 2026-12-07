import { noise, tone, type SoundVoice } from './combatSound.ts';
import { beastLevelProgress, levelProgress, type BeastId, type Progress } from '../game/battle.ts';
import type { Bag } from '../game/inventory.ts';
export type UiCue = 'click' | 'reward' | 'card' | 'travel' | 'interact' | 'open' | 'close' | 'select' | 'equip' | 'upgrade' | 'craft' | 'level' | 'blocked';
// Original short layered effects. No samples, network or gameplay RNG.
export const UI_SOUNDS: Record<UiCue, readonly SoundVoice[]> = {
    click: [tone(720, 490, .055, .028, 'triangle')],
    open: [tone(440, 740, .16, .036), tone(880, 1100, .16, .023, 'sine', .03)],
    close: [tone(620, 320, .13, .034)],
    select: [tone(660, 880, .11, .047), tone(1100, 1320, .14, .026, 'sine', .025)],
    interact: [tone(440, 620, .14, .045, 'triangle')],
    equip: [noise(1700, .09, .058), tone(1180, 640, .19, .05, 'triangle')],
    upgrade: [tone(523, 784, .24, .06), tone(784, 1047, .25, .045, 'sine', .055)],
    craft: [noise(1200, .11, .09), tone(970, 440, .22, .08, 'triangle'), tone(380, 125, .14, .065)],
    reward: [tone(523, 523, .15, .055), tone(659, 659, .20, .045, 'sine', .065), tone(784, 784, .23, .04, 'sine', .12)],
    card: [tone(523, 659, .25, .07), tone(784, 1047, .29, .06, 'sine', .08), tone(1319, 1568, .34, .05, 'sine', .16)],
    level: [tone(523, 659, .24, .07), tone(784, 1047, .29, .06, 'triangle', .07), tone(1047, 1319, .35, .045, 'sine', .15)],
    travel: [noise(750, .28, .075), tone(250, 460, .26, .06)],
    blocked: [tone(280, 190, .12, .045, 'triangle')]
};
export type UiSoundState = {
    overlay: string | null;
    zone: string;
    bag: Bag;
    progress: Progress;
    team: readonly BeastId[];
    notice: string | null;
    card: boolean;
};
const changed = (a: unknown, b: unknown) => JSON.stringify(a ?? {}) !== JSON.stringify(b ?? {});
// Committed-state feedback only; blocked operations and no-op updates do not sound successful.
export function uiTransitionCue(prev: UiSoundState, next: UiSoundState): UiCue | undefined {
    if (next.card && !prev.card)
        return 'card';
    if (next.zone !== prev.zone)
        return 'travel';
    if (next.progress.cards.length < prev.progress.cards.length || next.progress.xp < prev.progress.xp)
        return undefined;
    if (levelProgress(next.progress.xp).level > levelProgress(prev.progress.xp).level || next.progress.cards.some(id => prev.progress.cards.includes(id) && beastLevelProgress(id as BeastId, next.progress).level > beastLevelProgress(id as BeastId, prev.progress).level))
        return 'level';
    if (next.bag.crafted.some(id => !prev.bag.crafted.includes(id)))
        return 'craft';
    if (changed(prev.bag.equipment, next.bag.equipment))
        return 'equip';
    if (changed(prev.progress.beastSkillMastery, next.progress.beastSkillMastery) || changed(prev.progress.beastTalents, next.progress.beastTalents) || changed(prev.bag.gearUpgrades, next.bag.gearUpgrades) || changed(prev.bag.summoner, next.bag.summoner))
        return 'upgrade';
    if (changed(prev.team, next.team))
        return 'select';
    if (next.notice && next.notice !== prev.notice || Object.entries(next.bag.items).some(([id, n]) => (n ?? 0) > (prev.bag.items[id as keyof Bag['items']] ?? 0)))
        return 'reward';
    if (next.overlay !== prev.overlay)
        return next.overlay ? 'open' : 'close';
    return undefined;
}
