import type { Zone } from '../game/world.ts';
// Original eight-bar scores, written for Summoner's Chronicles. MIDI pitches;
// zero is a rest. Each melody entry spans an eighth note (or ties via duration).
export type MusicTheme = 'harbor' | 'moonshore' | 'clearing' | 'forest' | 'tower' | 'duel' | 'guardian';
export type MusicScene = {
    zone: Zone;
    enemyId?: string;
    finished?: boolean;
};
export function themeFor(scene: MusicScene): MusicTheme {
    if (scene.enemyId)
        return scene.enemyId === 'aether' ? 'guardian' : 'duel';
    return scene.zone === 'city' ? 'harbor' : scene.zone === 'city2' ? 'moonshore' : scene.zone === 'clearing' ? 'clearing' : scene.zone === 'forest' || scene.zone === 'valley' ? 'forest' : 'tower';
}
type Instrument = 'harp' | 'bell' | 'flute' | 'strings' | 'bass' | 'drum';
type Score = {
    bpm: number;
    lead: Instrument;
    chords: readonly (readonly number[])[];
    melody: readonly (readonly number[])[];
    rhythm: 'gentle' | 'mystic' | 'march' | 'epic';
};
export const MUSIC_SCORES: Record<MusicTheme, Score> = {
    harbor: { bpm: 82, lead: 'harp', rhythm: 'gentle', chords: [[48, 55, 60, 64], [45, 52, 57, 60], [41, 48, 53, 57], [43, 50, 55, 59], [48, 55, 60, 64], [45, 52, 57, 60], [41, 48, 53, 57], [43, 50, 55, 59]], melody: [[72, 0, 76, 79, 76, 0, 74, 0], [72, 0, 69, 72, 76, 0, 72, 0], [69, 0, 72, 77, 76, 0, 72, 0], [71, 0, 74, 79, 74, 0, 71, 0], [76, 0, 79, 81, 79, 0, 76, 0], [72, 0, 76, 84, 81, 0, 76, 0], [77, 0, 76, 72, 69, 0, 72, 0], [74, 0, 71, 67, 71, 0, 0, 0]] },
    moonshore: { bpm: 68, lead: 'bell', rhythm: 'mystic', chords: [[45, 52, 57, 60], [41, 48, 53, 57], [48, 55, 60, 64], [43, 50, 55, 59], [45, 52, 57, 60], [38, 45, 50, 53], [41, 48, 53, 57], [40, 47, 52, 56]], melody: [[76, 0, 0, 72, 71, 0, 69, 0], [72, 0, 0, 77, 76, 0, 72, 0], [79, 0, 0, 76, 74, 0, 72, 0], [71, 0, 74, 0, 67, 0, 0, 0], [81, 0, 0, 76, 72, 0, 69, 0], [74, 0, 0, 77, 76, 0, 74, 0], [72, 0, 69, 0, 65, 0, 69, 0], [71, 0, 68, 0, 64, 0, 0, 0]] },
    clearing: { bpm: 96, lead: 'flute', rhythm: 'gentle', chords: [[50, 57, 62, 66], [43, 50, 55, 59], [45, 52, 57, 61], [50, 57, 62, 66], [47, 54, 59, 62], [43, 50, 55, 59], [40, 47, 52, 55], [45, 52, 57, 61]], melody: [[74, 76, 78, 0, 81, 0, 78, 76], [74, 0, 71, 74, 79, 0, 76, 0], [73, 76, 81, 0, 83, 81, 76, 0], [78, 0, 74, 76, 74, 0, 0, 0], [71, 74, 78, 0, 83, 0, 81, 78], [79, 0, 74, 71, 74, 0, 79, 0], [76, 78, 79, 0, 76, 0, 71, 0], [73, 0, 76, 74, 73, 0, 69, 0]] },
    forest: { bpm: 72, lead: 'flute', rhythm: 'mystic', chords: [[50, 57, 62, 65], [46, 53, 58, 62], [48, 55, 60, 64], [45, 52, 57, 60], [50, 57, 62, 65], [43, 50, 55, 58], [46, 53, 58, 62], [45, 52, 57, 61]], melody: [[74, 0, 0, 77, 76, 0, 69, 0], [70, 0, 74, 0, 77, 0, 0, 0], [72, 0, 0, 76, 79, 0, 76, 0], [69, 0, 72, 0, 76, 0, 0, 0], [81, 0, 0, 77, 76, 0, 74, 0], [70, 0, 67, 0, 74, 0, 0, 0], [77, 0, 74, 0, 70, 0, 69, 0], [73, 0, 0, 76, 69, 0, 0, 0]] },
    tower: { bpm: 60, lead: 'bell', rhythm: 'mystic', chords: [[38, 45, 50, 53], [39, 46, 51, 55], [38, 45, 50, 53], [33, 40, 45, 49], [34, 41, 46, 50], [36, 43, 48, 51], [38, 45, 50, 53], [33, 40, 45, 49]], melody: [[62, 0, 0, 0, 65, 0, 64, 0], [63, 0, 0, 0, 67, 0, 0, 0], [69, 0, 0, 65, 62, 0, 0, 0], [61, 0, 0, 0, 64, 0, 0, 0], [70, 0, 0, 65, 62, 0, 0, 0], [67, 0, 0, 0, 63, 0, 60, 0], [65, 0, 64, 0, 62, 0, 0, 0], [61, 0, 0, 0, 57, 0, 0, 0]] },
    duel: { bpm: 124, lead: 'strings', rhythm: 'march', chords: [[45, 52, 57, 60], [41, 48, 53, 57], [48, 55, 60, 64], [43, 50, 55, 59], [45, 52, 57, 60], [38, 45, 50, 53], [41, 48, 53, 57], [40, 47, 52, 56]], melody: [[69, 69, 72, 76, 74, 72, 69, 0], [72, 72, 77, 76, 72, 69, 65, 0], [67, 72, 76, 79, 76, 74, 72, 0], [71, 74, 79, 74, 71, 67, 71, 0], [76, 76, 81, 84, 81, 79, 76, 0], [74, 74, 77, 81, 79, 77, 74, 0], [77, 76, 72, 69, 72, 77, 76, 0], [68, 71, 76, 74, 71, 68, 64, 0]] },
    guardian: { bpm: 108, lead: 'strings', rhythm: 'epic', chords: [[38, 45, 50, 53], [34, 41, 46, 50], [39, 46, 51, 55], [33, 40, 45, 49], [38, 45, 50, 53], [36, 43, 48, 51], [34, 41, 46, 50], [33, 40, 45, 49]], melody: [[74, 0, 77, 81, 86, 0, 81, 77], [82, 0, 77, 74, 70, 0, 74, 77], [79, 0, 82, 86, 87, 0, 86, 82], [81, 0, 76, 73, 69, 0, 73, 76], [86, 86, 84, 81, 77, 0, 81, 86], [84, 0, 79, 75, 72, 0, 75, 79], [82, 82, 81, 77, 74, 0, 77, 82], [81, 0, 76, 73, 69, 0, 73, 0]] }
};
export const MUSIC_RATE = 22050;
export function themeSeconds(theme: MusicTheme) { return 32 * 60 / MUSIC_SCORES[theme].bpm; }
// Generate a finite, seamless mono loop. Ring-buffer mixing carries note tails
// and short stereo-free echo over the loop seam. No gameplay RNG or network.
export function renderMusic(theme: MusicTheme, rate = MUSIC_RATE): Float32Array {
    const score = MUSIC_SCORES[theme], beat = 60 / score.bpm, n = Math.round(32 * beat * rate), out = new Float32Array(n);
    const tau = 2 * Math.PI;
    let seed = 12347;
    const add = (pitch: number, start: number, length: number, amp: number, instrument: Instrument) => {
        const begin = Math.round(start * beat * rate), count = Math.round(length * beat * rate), freq = 440 * 2 ** ((pitch - 69) / 12), phase = tau * freq / rate;
        const attack = instrument === 'strings' ? .095 : instrument === 'flute' ? .055 : .012;
        const release = instrument === 'strings' ? .22 : instrument === 'flute' ? .14 : .09;
        for (let i = 0; i < count; i++) {
            const t = i / rate, left = (count - i) / rate, env = Math.min(1, t / attack, left / release);
            let wave = 0;
            const x = i * phase;
            if (instrument === 'harp')
                wave = (Math.sin(x) + .28 * Math.sin(2 * x) + .13 * Math.sin(3 * x)) * Math.exp(-3.4 * t);
            else if (instrument === 'bell')
                wave = (Math.sin(x) + .24 * Math.sin(2.01 * x) + .13 * Math.sin(3.02 * x)) * Math.exp(-2.1 * t);
            else if (instrument === 'flute') {
                const v = .14 * Math.sin(tau * 4.6 * t);
                wave = Math.sin(x + v) + .17 * Math.sin(2 * x + v) + .05 * Math.sin(3 * x);
            }
            else if (instrument === 'strings') {
                const v = .21 * Math.sin(tau * 4.3 * t);
                wave = .67 * Math.sin(x + v) + .20 * Math.sin(2 * x + v) + .10 * Math.sin(3 * x) + .05 * Math.sin(4 * x);
            }
            else if (instrument === 'bass')
                wave = (Math.sin(x) + .18 * Math.sin(2 * x)) * Math.exp(-1.7 * t);
            else {
                seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
                wave = (.86 * Math.sin(tau * (55 * t + 2 * (1 - Math.exp(-18 * t)))) + .14 * (seed / 2147483648 - 1)) * Math.exp(-13 * t);
            }
            out[(begin + i) % n] += wave * env * amp;
        }
    };
    for (let bar = 0; bar < 8; bar++) {
        const start = bar * 4, chord = score.chords[bar], driven = score.rhythm === 'march' || score.rhythm === 'epic';
        // Sustained harmony and a distinct accompaniment pattern for each mood.
        for (const p of chord.slice(1))
            add(p, start, 4.18, driven ? .035 : .028, 'strings');
        if (driven) {
            for (let b = 0; b < 4; b++) {
                add(chord[0], start + b, .83, .105, 'bass');
                add(chord[1] + 12, start + b + .5, .46, .05, 'harp');
                if (b % 2 === 0 || score.rhythm === 'epic')
                    add(36, start + b, .46, b % 2 === 0 ? .11 : .06, 'drum');
            }
        }
        else {
            add(chord[0], start, 2.7, .09, 'bass');
            add(chord[1], start + 2, 2, .055, 'bass');
            const pattern = score.rhythm === 'gentle' ? [0, 1, 2, 3, 2, 1, 3, 2] : [0, 2, 1, 3];
            for (let j = 0; j < pattern.length; j++)
                add(chord[pattern[j]] + 12, start + j * 4 / pattern.length, 1.35, .055, score.rhythm === 'gentle' ? 'harp' : 'bell');
        }
        const notes = score.melody[bar];
        for (let j = 0; j < notes.length; j++)
            if (notes[j]) {
                let span = 1;
                while (j + span < notes.length && !notes[j + span])
                    span++;
                add(notes[j], start + j * .5, Math.min(span * .5 + .14, 2.1), driven ? .105 : .12, score.lead);
            }
    }
    const dry = out.slice(), echo1 = Math.round(rate * .183), echo2 = Math.round(rate * .337);
    let peak = 0;
    for (let i = 0; i < n; i++) {
        out[i] += dry[(i + n - echo1) % n] * .16 + dry[(i + n - echo2) % n] * .085;
        peak = Math.max(peak, Math.abs(out[i]));
    }
    // Match headroom between tracks; master/ambient/effects remain independent.
    const scale = .46 / Math.max(.46, peak);
    for (let i = 0; i < n; i++)
        out[i] *= scale;
    return out;
}
