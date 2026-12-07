import type { Beast, Element, VisualPhase } from '../game/battle.ts';
import { impactMs, phaseMs } from '../components/battleMotion.ts';
import { beastMoveFx, type FxMotif } from '../components/beastBattleFx.ts';
export type CombatCue = 'swing' | 'weapon' | 'guard' | 'switch' | 'freeze' | 'burn' | 'bleed' | 'heal' | 'hit' | 'shield' | 'shieldHit' | 'break' | 'pierce' | 'drain' | 'passive' | 'charge' | 'victory' | 'defeat' | Element;
export type SoundVoice = {
    kind: 'tone';
    frequency: number;
    end: number;
    duration: number;
    level: number;
    wave: OscillatorType;
    delay: number;
} | {
    kind: 'noise';
    frequency: number;
    duration: number;
    level: number;
    filter: BiquadFilterType;
    delay: number;
};
export const tone = (frequency: number, end: number, duration: number, level: number, wave: OscillatorType = 'sine', delay = 0): SoundVoice => ({ kind: 'tone', frequency, end, duration, level, wave, delay });
export const noise = (frequency: number, duration: number, level: number, filter: BiquadFilterType = 'bandpass', delay = 0): SoundVoice => ({ kind: 'noise', frequency, duration, level, filter, delay });
// Original synthesized sound recipes. No external recordings and no gameplay RNG.
export const COMBAT_SOUNDS: Record<CombatCue, readonly SoundVoice[]> = {
    swing: [noise(1350, .15, .12, 'bandpass'), tone(560, 170, .15, .045, 'triangle')],
    weapon: [noise(2500, .15, .10), tone(1180, 480, .20, .06, 'triangle')],
    guard: [tone(220, 320, .20, .065, 'triangle'), noise(600, .16, .055)],
    switch: [noise(950, .21, .075, 'bandpass'), tone(370, 620, .19, .04)],
    freeze: [tone(1580, 1060, .18, .055), tone(2150, 1420, .22, .038, 'sine', .035)],
    burn: [noise(1150, .23, .085), tone(165, 80, .20, .055, 'triangle')],
    bleed: [noise(430, .12, .09), tone(145, 58, .14, .06)],
    heal: [tone(523, 784, .34, .075), tone(659, 1047, .30, .055, 'sine', .065)],
    hit: [noise(690, .12, .15), tone(150, 48, .18, .11, 'triangle')],
    shield: [tone(370, 740, .27, .07, 'triangle'), tone(880, 1320, .29, .045, 'sine', .045)],
    shieldHit: [tone(930, 360, .18, .075, 'triangle'), noise(1250, .13, .08)],
    break: [noise(2000, .25, .10), tone(1550, 210, .28, .065, 'triangle')],
    pierce: [tone(900, 190, .15, .055, 'triangle'), noise(2200, .14, .075)],
    drain: [tone(680, 190, .27, .055, 'triangle'), tone(340, 125, .24, .05, 'sine', .045)],
    passive: [tone(660, 880, .18, .045), tone(990, 1320, .21, .035, 'sine', .04)],
    charge: [tone(135, 340, .36, .085, 'triangle')],
    water: [noise(520, .32, .12, 'lowpass'), tone(440, 145, .29, .075)],
    nature: [noise(1200, .28, .10), tone(392, 659, .29, .055, 'sine', .02)],
    fire: [noise(900, .33, .115), tone(195, 58, .30, .085, 'triangle')],
    lightning: [noise(2450, .15, .10), tone(1250, 160, .19, .075, 'triangle')],
    earth: [noise(290, .32, .14, 'lowpass'), tone(115, 39, .32, .11, 'triangle')],
    air: [noise(1450, .33, .11, 'bandpass'), tone(740, 240, .27, .055)],
    victory: [tone(523, 523, .17, .085, 'triangle'), tone(659, 659, .19, .075, 'triangle', .12), tone(784, 784, .28, .08, 'sine', .24)],
    defeat: [tone(330, 294, .22, .08, 'triangle'), tone(262, 196, .32, .075, 'sine', .18)]
};
// Layered impact recipes replace (rather than stack on) the normal hit.
const HEAVY_HIT = [noise(400, .23, .15, 'lowpass'), tone(135, 34, .29, .13, 'triangle')];
const FINAL_HIT = [noise(620, .18, .13), tone(220, 42, .38, .10, 'triangle')];
const STAR_HIT = [noise(420, .23, .12, 'lowpass'), tone(660, 90, .28, .09, 'triangle')];
// Use the existing visual motif; these are sound colors, not new gameplay elements.
const MOTIF_SOUNDS: Partial<Record<FxMotif, readonly SoundVoice[]>> = {
    ice: [noise(2200, .19, .075), tone(1540, 720, .30, .055, 'sine', .025)],
    snow: [noise(1100, .31, .07), tone(1320, 880, .32, .045)],
    shadow: [tone(210, 62, .34, .095, 'triangle'), noise(480, .29, .075, 'lowpass')],
    void: [tone(280, 46, .38, .09, 'triangle'), tone(410, 110, .31, .055, 'sine', .035)],
    moon: [tone(440, 740, .31, .055), tone(1175, 880, .26, .04, 'sine', .06)],
    sun: [tone(587, 880, .31, .065), tone(1175, 1568, .27, .045, 'sine', .04)],
    rune: [tone(330, 550, .29, .06, 'triangle'), tone(990, 660, .29, .035, 'sine', .04)],
    crystal: [tone(1400, 900, .26, .055), tone(2100, 1320, .29, .04, 'sine', .035)],
    metal: COMBAT_SOUNDS.weapon, claw: COMBAT_SOUNDS.swing, fang: COMBAT_SOUNDS.swing,
    horn: COMBAT_SOUNDS.earth, wave: COMBAT_SOUNDS.water, flame: COMBAT_SOUNDS.fire,
    lava: COMBAT_SOUNDS.fire, leaf: COMBAT_SOUNDS.nature, vine: COMBAT_SOUNDS.nature,
    bolt: COMBAT_SOUNDS.lightning, stone: COMBAT_SOUNDS.earth, wind: COMBAT_SOUNDS.air,
    feather: [noise(1050, .22, .095), tone(680, 350, .21, .035)]
};
export function motifVoices(phase: VisualPhase, cue: CombatCue, actor?: Beast): readonly SoundVoice[] {
    const motif = actor && cue === phase.element ? beastMoveFx(actor.id, phase.action, actor.trial)?.motif : undefined;
    return motif ? MOTIF_SOUNDS[motif] ?? impactVoices(phase, cue) : impactVoices(phase, cue);
}
export function impactVoices(p: VisualPhase, cue: CombatCue): readonly SoundVoice[] {
    if (cue !== 'hit')
        return COMBAT_SOUNDS[cue];
    if (p.bossBurst?.kind === 'star' && !p.bossBurst.interrupted)
        return STAR_HIT;
    if ((p.allyDelta < 0 && p.allyHp === 0) || (p.enemyDelta < 0 && p.enemyHp === 0))
        return FINAL_HIT;
    if (p.action === 'heavy' && p.attack)
        return HEAVY_HIT;
    return COMBAT_SOUNDS.hit;
}
export type CombatSoundEvent = {
    cue: CombatCue;
    offset: number;
    strength: number;
};
export function combatSoundPlan(p: VisualPhase, actor?: Beast): CombatSoundEvent[] {
    const out: CombatSoundEvent[] = [];
    const add = (cue: CombatCue, offset: number, strength = 1) => {
        if (!out.some(v => v.cue === cue))
            out.push({ cue, offset, strength });
    };
    const impact = impactMs(p) / 1000;
    const ticks = p.turnEffects ?? [];
    if (ticks.includes('burn'))
        add('burn', 0, .7);
    if (ticks.includes('bleed'))
        add('bleed', 0, .7);
    if (ticks.includes('freeze'))
        add('freeze', 0);
    if (p.action === 'switch')
        add('switch', 0);
    else if (p.action !== 'skip') {
        if (p.action === 'attack')
            add('swing', impact - .1);
        else if (p.action === 'weapon')
            add('weapon', impact - .1);
        else if (p.action === 'guard')
            add('guard', .03);
        else {
            if (p.action === 'heavy' && !p.bossBurst?.followup)
                add('charge', 0);
            const delivery = actor ? beastMoveFx(actor.id, p.action, actor.trial)?.delivery : undefined;
            add(p.element, delivery === 'contact' ? impact - .1 : p.action === 'heavy' ? .11 : .04, p.action === 'heavy' ? 1.15 : 1);
        }
    }
    const targetDelta = p.side === 'ally' ? p.enemyDelta : p.allyDelta;
    const ownDelta = p.side === 'ally' ? p.allyDelta : p.enemyDelta;
    if (targetDelta < 0 || (ownDelta < 0 && !ticks.includes('burn') && !ticks.includes('bleed')))
        add('hit', impact);
    if (p.allyShieldDelta > 0 || p.enemyShieldDelta > 0)
        add('shield', impact, .85);
    if (p.allyShieldDelta < 0 || p.enemyShieldDelta < 0) {
        const broken = (p.allyShieldDelta < 0 && p.allyCombat.shield === 0) || (p.enemyShieldDelta < 0 && p.enemyCombat.shield === 0);
        add(broken ? 'break' : 'shieldHit', impact);
    }
    if (p.allyDelta > 0 || p.enemyDelta > 0)
        add('heal', ticks.includes('regen') ? .04 : impact, .85);
    if ((p.skillEvents?.pierced ?? 0) > 0)
        add('pierce', impact, .8);
    if ((p.skillEvents?.drained ?? 0) > 0)
        add('drain', impact, .8);
    if (p.passives.length)
        add('passive', impact + .06, .8);
    return out.sort((a, b) => a.offset - b.offset);
}
// Keep the scheduled sound inside the exact visual phase window (including reduced motion).
export function combatVoices(p: VisualPhase, durationMs: number, actor?: Beast): SoundVoice[] {
    const scale = Math.min(1, durationMs / phaseMs(p));
    return combatSoundPlan(p, actor).flatMap(event => motifVoices(p, event.cue, actor).map(v => ({ ...v, delay: (event.offset + v.delay) * scale, duration: Math.max(.025, v.duration * scale), level: v.level * event.strength }))).map(v => ({ ...v, duration: Math.min(v.duration, Math.max(.025, durationMs / 1000 - v.delay - .012)) }));
}
// A completed battle restored from storage must not replay its result cue.
export function battleOutcome(previouslyActive: boolean, status: 'active' | 'victory' | 'defeat' | undefined, animating: boolean) {
    if (!status)
        return { active: false, cue: undefined };
    if (status === 'active')
        return { active: true, cue: undefined };
    if (animating)
        return { active: previouslyActive, cue: undefined };
    return { active: false, cue: previouslyActive ? status : undefined };
}
