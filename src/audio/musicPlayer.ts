import type { MusicTheme } from './musicScore.ts';
// Literal paths are transformed by Vite (including the GitHub Pages base path).
export const MUSIC_URLS: Record<MusicTheme, string> = {
    harbor: new URL('../assets/music/harbor.wav', import.meta.url).href,
    moonshore: new URL('../assets/music/moonshore.wav', import.meta.url).href,
    clearing: new URL('../assets/music/clearing.wav', import.meta.url).href,
    forest: new URL('../assets/music/forest.wav', import.meta.url).href,
    tower: new URL('../assets/music/tower.wav', import.meta.url).href,
    duel: new URL('../assets/music/duel.wav', import.meta.url).href,
    guardian: new URL('../assets/music/guardian.wav', import.meta.url).href,
};
// Per-theme RMS-derived trims; original WAV assets and user sliders remain intact.
export const MUSIC_TRIM: Readonly<Record<MusicTheme, number>> = { harbor: .92, moonshore: .95, clearing: .64, forest: .65, tower: 1, duel: .88, guardian: .9 };
type MusicLoop = {
    source: AudioBufferSourceNode;
    gain: GainNode;
    theme: MusicTheme;
};
// At most two playing sources: current and outgoing. Lazy async decode avoids
// synthesizing long tracks on the game's animation thread. Stale completions
// never start a track after travel, mute, visibility change or disposal.
export class MusicPlayer {
    private current: MusicLoop | null = null;
    private fading: MusicLoop | null = null;
    private cache = new Map<MusicTheme, AudioBuffer>();
    private pending = new Map<MusicTheme, Promise<AudioBuffer>>();
    private requested: MusicTheme | null = null;
    private revision = 0;
    private disposed = false;
    private abort = new AbortController();
    private bus: GainNode;
    private ctx: AudioContext;
    constructor(ctx: AudioContext, master: GainNode) { this.ctx = ctx; this.bus = ctx.createGain(); this.bus.gain.value = 0; this.bus.connect(master); }
    private release(loop: MusicLoop | null) {
        if (!loop)
            return;
        loop.source.onended = null;
        try {
            loop.source.stop();
        }
        catch { }
        loop.source.disconnect();
        loop.gain.disconnect();
    }
    private volume(node: GainNode, value: number, seconds: number) { const t = this.ctx.currentTime; node.gain.cancelScheduledValues(t); node.gain.setTargetAtTime(value, t, seconds); }
    private load(theme: MusicTheme): Promise<AudioBuffer> {
        const cached = this.cache.get(theme);
        if (cached)
            return Promise.resolve(cached);
        const loading = this.pending.get(theme);
        if (loading)
            return loading;
        const job = (async () => {
            const response = await fetch(MUSIC_URLS[theme], { signal: this.abort.signal });
            if (!response.ok)
                throw new Error('Music resource unavailable');
            const bytes = await response.arrayBuffer();
            if (this.disposed)
                throw new Error('Music player disposed');
            const buffer = await this.ctx.decodeAudioData(bytes);
            if (!this.disposed)
                this.cache.set(theme, buffer);
            return buffer;
        })();
        this.pending.set(theme, job);
        void job.then(() => this.pending.delete(theme), () => this.pending.delete(theme));
        return job;
    }
    private start(theme: MusicTheme, buffer: AudioBuffer) {
        const source = this.ctx.createBufferSource(), gain = this.ctx.createGain();
        source.buffer = buffer;
        source.loop = true;
        gain.gain.value = 0;
        source.connect(gain);
        gain.connect(this.bus);
        const loop = { source, gain, theme };
        try {
            source.start();
        }
        catch (error) {
            this.release(loop);
            throw error;
        }
        this.release(this.fading);
        this.fading = this.current;
        this.current = loop;
        this.volume(gain, MUSIC_TRIM[theme], .23);
        const old = this.fading;
        if (old) {
            this.volume(old.gain, 0, .23);
            old.source.onended = () => {
                old.source.disconnect();
                old.gain.disconnect();
                if (this.fading === old)
                    this.fading = null;
            };
            old.source.stop(this.ctx.currentTime + 1.2);
        }
    }
    sync(theme: MusicTheme | null, level: number, allowed: boolean) {
        if (this.disposed)
            return;
        if (!allowed || !theme || level <= 0) {
            this.stop();
            return;
        }
        this.volume(this.bus, level, .12);
        if (this.requested === theme)
            return;
        this.requested = theme;
        const revision = ++this.revision;
        if (this.current?.theme === theme)
            return;
        const commit = (buffer: AudioBuffer) => {
            if (!this.disposed && this.revision === revision && this.requested === theme)
                this.start(theme, buffer);
        };
        const failed = () => {
            if (!this.disposed && this.revision === revision)
                this.stop();
        };
        const cached = this.cache.get(theme);
        if (cached) {
            try {
                commit(cached);
            }
            catch {
                failed();
            }
        }
        else
            void this.load(theme).then(commit).catch(failed);
    }
    stop() { this.revision++; this.requested = null; this.volume(this.bus, 0, .03); this.release(this.current); this.release(this.fading); this.current = null; this.fading = null; }
    dispose() {
        if (this.disposed)
            return;
        this.stop();
        this.disposed = true;
        this.abort.abort();
        this.cache.clear();
        this.pending.clear();
        this.bus.disconnect();
    }
}
