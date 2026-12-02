// Deterministic circular ambience; no downloads or gameplay RNG.
export type AmbientTexture = 'rain' | 'fire';
export const AMBIENT_RATE = 22050;
export const AMBIENT_SECONDS = 12;
export function renderAmbientTexture(kind: AmbientTexture, rate = AMBIENT_RATE): Float32Array {
    const n = Math.round(rate * AMBIENT_SECONDS), out = new Float32Array(n);
    let seed = kind === 'rain' ? 714903 : 123781;
    const random = () => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 4294967296; };
    const raw = Float32Array.from({ length: n }, () => random() * 2 - 1);
    const alpha = 1 - Math.exp(-2 * Math.PI * (kind === 'rain' ? 1050 : 490) / rate), slowAlpha = 1 - Math.exp(-2 * Math.PI * 95 / rate);
    let low = 0, slow = 0;
    // Settle filters across the loop boundary before writing samples.
    for (let pass = 0; pass < 2; pass++) {
        for (let i = 0; i < n; i++) {
            low += alpha * (raw[i] - low);
            slow += slowAlpha * (low - slow);
            if (pass === 1)
                out[i] = kind === 'rain' ? (low - slow) * (.25 + .035 * Math.sin(2 * Math.PI * i / n * 3)) : (low - slow) * .025;
        }
    }
    // Rounded individual drops and sparse ember pops, without sharp impulses.
    for (let k = 0; k < (kind === 'rain' ? 330 : 34); k++) {
        const start = Math.floor(random() * n), length = Math.max(2, Math.floor(rate * (kind === 'rain' ? .025 + random() * .045 : .035 + random() * .09)));
        const amplitude = (kind === 'rain' ? .035 : .19) * (.35 + random() * .65), hz = kind === 'rain' ? 380 + random() * 760 : 150 + random() * 430;
        let smooth = 0;
        for (let j = 0; j < length; j++) {
            const x = j / (length - 1), envelope = Math.sin(Math.PI * x) ** 2;
            smooth += alpha * (random() * 2 - 1 - smooth);
            out[(start + j) % n] += amplitude * envelope * (.65 * smooth + .35 * Math.sin(2 * Math.PI * hz * j / rate * (1 - .18 * x)));
        }
    }
    let sum = 0, peak = 0;
    for (const sample of out)
        sum += sample;
    for (let i = 0; i < n; i++) {
        out[i] -= sum / n;
        peak = Math.max(peak, Math.abs(out[i]));
    }
    const scale = Math.min(1, (kind === 'rain' ? .25 : .16) / Math.max(peak, .001));
    for (let i = 0; i < n; i++)
        out[i] *= scale;
    return out;
}
