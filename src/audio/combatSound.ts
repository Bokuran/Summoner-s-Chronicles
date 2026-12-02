import type { Element, VisualPhase } from '../game/battle.ts';
import { impactMs, phaseMs } from '../components/battleMotion.ts';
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
const tone = (frequency: number, end: number, duration: number, level: number, wave: OscillatorType = 'sine', delay = 0): SoundVoice => ({ kind: 'tone', frequency, end, duration, level, wave, delay });
const noise = (frequency: number, duration: number, level: number, filter: BiquadFilterType = 'bandpass', delay = 0): SoundVoice => ({ kind: 'noise', frequency, duration, level, filter, delay });
// Original synthesized sound recipes. No external recordings and no gameplay RNG.
export const COMBAT_SOUNDS: Record<CombatCue, readonly SoundVoice[]> = {
    swing: [noise(1100, .19, .14, 'highpass'), tone(340, 120, .18, .065, 'triangle')],
    weapon: [noise(2900, .19, .14, 'bandpass'), tone(950, 410, .22, .07, 'triangle')],
    guard: [tone(180, 260, .23, .075, 'triangle'), noise(480, .17, .09)],
    switch: [noise(1300, .25, .11, 'highpass'), tone(330, 520, .21, .05)],
    freeze: [tone(1700, 1150, .16, .075, 'sine'), tone(2400, 1600, .15, .04, 'sine', .04)],
    burn: [noise(1400, .18, .10, 'bandpass'), tone(95, 70, .15, .04, 'triangle')],
    bleed: [noise(500, .13, .10), tone(130, 65, .12, .055)],
    heal: [tone(523, 659, .22, .065), tone(784, 1047, .18, .05, 'sine', .045)],
    hit: [noise(550, .15, .14), tone(120, 52, .17, .085, 'triangle')],
    shield: [tone(420, 840, .20, .075, 'sine'), tone(630, 940, .19, .045, 'triangle')],
    shieldHit: [tone(720, 460, .16, .07, 'triangle'), noise(1550, .12, .09)],
    break: [noise(2100, .23, .10, 'bandpass'), tone(1800, 280, .23, .07, 'triangle')],
    pierce: [tone(1050, 180, .16, .08, 'sawtooth'), noise(2100, .15, .09)],
    drain: [tone(860, 220, .20, .065, 'triangle'), tone(430, 160, .18, .05, 'sine', .04)],
    passive: [tone(880, 1175, .15, .055), tone(1320, 1568, .13, .035, 'sine', .045)],
    charge: [tone(170, 400, .26, .07, 'triangle')],
    water: [noise(780, .24, .13, 'lowpass'), tone(510, 190, .22, .065)],
    nature: [noise(1850, .21, .12, 'bandpass'), tone(440, 660, .23, .055, 'triangle')],
    fire: [noise(1150, .26, .12, 'bandpass'), tone(160, 65, .25, .08, 'triangle')],
    lightning: [noise(2400, .13, .10, 'bandpass'), tone(1150, 210, .14, .055, 'triangle')],
    earth: [noise(260, .27, .15, 'lowpass'), tone(90, 43, .27, .09, 'triangle')],
    air: [noise(1150, .27, .14, 'highpass'), tone(780, 330, .24, .06)],
    victory: [tone(523, 523, .17, .085, 'triangle'), tone(659, 659, .19, .075, 'triangle', .12), tone(784, 784, .28, .08, 'sine', .24)],
    defeat: [tone(330, 294, .22, .08, 'triangle'), tone(262, 196, .32, .075, 'sine', .18)]
};
export type CombatSoundEvent = {
    cue: CombatCue;
    offset: number;
    strength: number;
};
export function combatSoundPlan(p: VisualPhase): CombatSoundEvent[] {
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
            if (p.action === 'heavy')
                add('charge', 0);
            add(p.element, p.action === 'heavy' ? .11 : .04, p.action === 'heavy' ? 1.15 : 1);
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
export function combatVoices(p: VisualPhase, durationMs: number): SoundVoice[] {
    const scale = Math.min(1, durationMs / phaseMs(p));
    return combatSoundPlan(p).flatMap(event => COMBAT_SOUNDS[event.cue].map(v => ({ ...v, delay: (event.offset + v.delay) * scale, duration: Math.max(.025, v.duration * scale), level: v.level * event.strength }))).map(v => ({ ...v, duration: Math.min(v.duration, Math.max(.025, durationMs / 1000 - v.delay - .012)) }));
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
