import { AMBIENT_RATE, renderAmbientTexture, type AmbientTexture } from './ambientTexture.ts';
import { MusicPlayer } from './musicPlayer.ts';
import { themeFor, type MusicScene } from './musicScore.ts';
import { COMBAT_SOUNDS, combatVoices, type SoundVoice } from './combatSound.ts';
import { UI_SOUNDS, type UiCue } from './uiSound.ts';
import type { Beast, VisualPhase } from '../game/battle.ts';
import { ambientProfile, advanceFootstep, footSurface, normalizeAudio, DEFAULT_AUDIO, type AudioSettings, type WorldSound, type Surface } from './audioModel.ts';
type Loop = {
    source: AudioBufferSourceNode;
    gain: GainNode;
    filter: BiquadFilterNode;
};
// Original procedural sound, no external assets or network. One context per mounted App.
export class GameAudio {
    private ctx: AudioContext | null = null;
    private master: GainNode | null = null;
    private ambience: GainNode | null = null;
    private effects: GainNode | null = null;
    private music: MusicPlayer | null = null;
    private scene: MusicScene | null = null;
    private noise: AudioBuffer | null = null;
    private loops: Record<string, Loop> = {};
    private settings = { ...DEFAULT_AUDIO };
    private hidden = false;
    private active = true;
    private remainder = 0;
    private nextAmbient = 0;
    private lastMix = -Infinity;
    private lastZone = '';
    private closed = false;
    private opening = false;
    private voices = new Set<AudioScheduledSourceNode>();
    private voiceNodes = new Map<AudioScheduledSourceNode, AudioNode[]>();
    private lastCue = -Infinity;
    private combatSources = new Set<AudioScheduledSourceNode>();
    private schedulingCombat = false;
    private rng = 183719;
    private random() { this.rng = (Math.imul(this.rng, 1664525) + 1013904223) >>> 0; return this.rng / 4294967296; }
    get available() { return !!this.ctx && this.ctx.state === 'running'; }
    async unlock() {
        if (this.closed || this.opening || !this.settings.enabled || this.hidden || this.available)
            return;
        this.opening = true;
        try {
            if (!this.ctx) {
                const c = new AudioContext();
                this.ctx = c;
                this.master = c.createGain();
                this.ambience = c.createGain();
                this.effects = c.createGain();
                this.master.gain.value = 0;
                this.ambience.gain.value = 0;
                this.effects.gain.value = 0;
                this.master.connect(c.destination);
                this.ambience.connect(this.master);
                this.effects.connect(this.master);
                this.music = new MusicPlayer(c, this.master);
                const noise = c.createBuffer(1, c.sampleRate * 4, c.sampleRate), data = noise.getChannelData(0);
                let seed = 94721;
                for (let i = 0; i < data.length; i++) {
                    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
                    data[i] = (seed / 2147483648 - 1) * .55;
                }
                this.noise = noise;
                this.loop('wind', 320, 'lowpass', .6);
                this.loop('rain', 1450, 'lowpass', .55, this.texture('rain'));
                this.loop('water', 650, 'lowpass', .55);
                this.loop('fire', 820, 'lowpass', .55, this.texture('fire'));
            }
            const ctx = this.ctx;
            if (ctx.state === 'suspended')
                await ctx.resume();
            if (!this.closed && this.ctx === ctx) {
                this.apply();
                if (this.canPlay() && this.settings.music > 0)
                    this.music?.preloadBattle();
                if (this.hidden && ctx.state === 'running')
                    await ctx.suspend();
            }
        }
        catch {
            this.disposeGraph();
        }
        finally {
            this.opening = false;
        }
    }
    private texture(kind: AmbientTexture) { const data = renderAmbientTexture(kind); const buffer = this.ctx!.createBuffer(1, data.length, AMBIENT_RATE); buffer.getChannelData(0).set(data); return buffer; }
    private loop(name: string, hz: number, type: BiquadFilterType, q: number, buffer = this.noise) { const c = this.ctx!; const source = c.createBufferSource(), filter = c.createBiquadFilter(), gain = c.createGain(); source.buffer = buffer; source.loop = true; filter.type = type; filter.frequency.value = hz; filter.Q.value = q; gain.gain.value = 0; source.connect(filter); filter.connect(gain); gain.connect(this.ambience!); source.start(0, this.random() * 3); this.loops[name] = { source, gain, filter }; }
    private ramp(node: GainNode | null, value: number, seconds = .15) {
        if (!node || !this.ctx)
            return;
        const t = this.ctx.currentTime;
        node.gain.cancelScheduledValues(t);
        node.gain.setTargetAtTime(value, t, seconds);
    }
    setSettings(value: AudioSettings) {
        const musicWasEnabled = this.settings.enabled && this.settings.master > 0 && this.settings.music > 0;
        this.settings = normalizeAudio(value);
        this.lastMix = -Infinity;
        if (!this.settings.enabled || !this.settings.master || !this.settings.ambient)
            this.clearAmbientLoops();
        if (!this.settings.enabled || !this.settings.master || !this.settings.effects)
            this.stopCombat();
        this.apply();
        if (!musicWasEnabled && this.settings.enabled && this.settings.master > 0 && this.settings.music > 0) {
            if (this.canPlay())
                this.music?.preloadBattle();
        }
        if (this.settings.enabled && !this.hidden && this.ctx?.state === 'suspended')
            void this.unlock();
    }
    setHidden(hidden: boolean) {
        this.hidden = hidden;
        this.lastMix = -Infinity;
        if (hidden)
            this.clearAmbientLoops();
        if (hidden) {
            for (const source of this.voices)
                this.releaseVoice(source, true);
        }
        this.remainder = 0;
        this.apply();
        if (hidden && this.master && this.ctx) {
            this.master.gain.cancelScheduledValues(this.ctx.currentTime);
            this.master.gain.setValueAtTime(0, this.ctx.currentTime);
        }
        const ctx = this.ctx;
        if (ctx) {
            // Reconcile again after async completion: tab visibility can change while pending.
            const sync = async () => {
                try {
                    if (this.hidden)
                        await ctx.suspend();
                    else if (this.settings.enabled)
                        await ctx.resume();
                    if (this.closed || this.ctx !== ctx)
                        return;
                    if (this.hidden && ctx.state === 'running')
                        await ctx.suspend();
                    else if (!this.hidden && this.settings.enabled && ctx.state === 'suspended')
                        await ctx.resume();
                    if (!this.closed && this.ctx === ctx)
                        this.apply();
                }
                catch { /* Browser policy may require a new user gesture. */ }
            };
            void sync();
        }
    }
    setWorldActive(active: boolean) {
        this.active = active;
        if (!active)
            this.clearAmbientLoops();
        if (active)
            this.stopCombat();
        this.remainder = 0;
        this.lastMix = -Infinity;
        this.apply();
    }
    setMusicScene(scene: MusicScene) { this.scene = scene; this.syncMusic(); }
    private syncMusic() {
        if (!this.music)
            return;
        try {
            this.music.sync(this.scene ? themeFor(this.scene) : null, this.settings.music * (this.scene?.finished ? .35 : 1), this.canPlay());
        }
        catch {
            try {
                this.music.dispose();
            }
            catch { }
            this.music = null;
        }
    }
    private clearAmbientLoops() {
        for (const loop of Object.values(this.loops))
            this.ramp(loop.gain, 0, .12);
    }
    private apply() { this.ramp(this.master, this.settings.enabled && !this.hidden ? this.settings.master : 0); this.ramp(this.ambience, this.active ? this.settings.ambient : 0); this.ramp(this.effects, this.settings.effects); this.syncMusic(); }
    private canPlay() { return this.available && this.settings.enabled && !this.hidden && this.settings.master > 0; }
    private track(source: AudioScheduledSourceNode, nodes: AudioNode[], end: number) {
        this.voices.add(source);
        this.voiceNodes.set(source, nodes);
        if (this.schedulingCombat)
            this.combatSources.add(source);
        source.onended = () => this.releaseVoice(source, false);
        try {
            source.stop(end);
        }
        catch {
            this.releaseVoice(source, true);
        }
    }
    private releaseVoice(source: AudioScheduledSourceNode, stop: boolean) {
        const nodes = this.voiceNodes.get(source);
        if (!nodes)
            return;
        this.voiceNodes.delete(source);
        this.voices.delete(source);
        this.combatSources.delete(source);
        source.onended = null;
        if (stop) {
            try {
                source.stop();
            }
            catch { }
        }
        source.disconnect();
        for (const node of nodes)
            node.disconnect();
    }
    private tone(freq: number, endFreq: number, length: number, level: number, bus: GainNode, type: OscillatorType = 'sine', delay = 0) {
        const c = this.ctx!;
        if (this.voices.size >= 24)
            return;
        const t = c.currentTime + delay, o = c.createOscillator(), g = c.createGain();
        o.type = type;
        o.frequency.setValueAtTime(freq, t);
        o.frequency.exponentialRampToValueAtTime(endFreq, t + length);
        g.gain.setValueAtTime(.0001, t);
        g.gain.exponentialRampToValueAtTime(Math.max(.0002, level), t + .012);
        g.gain.exponentialRampToValueAtTime(.0001, t + length);
        o.connect(g);
        g.connect(bus);
        o.start(t);
        this.track(o, [g], t + length + .01);
    }
    private burst(hz: number, length: number, level: number, bus: GainNode, type: BiquadFilterType = 'bandpass', delay = 0) {
        const c = this.ctx!;
        if (!this.noise || this.voices.size >= 24)
            return;
        const t = c.currentTime + delay, s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
        s.buffer = this.noise;
        f.type = type;
        f.frequency.value = hz;
        f.Q.value = .9;
        g.gain.setValueAtTime(.0001, t);
        g.gain.exponentialRampToValueAtTime(Math.max(.0002, level), t + .012);
        g.gain.exponentialRampToValueAtTime(.0001, t + length);
        s.connect(f);
        f.connect(g);
        g.connect(bus);
        s.start(t, this.random() * 2);
        this.track(s, [f, g], t + length + .01);
    }
    private stopCombat() {
        for (const source of this.combatSources)
            this.releaseVoice(source, true);
    }
    private playCombatVoices(voices: readonly SoundVoice[]) {
        if (!this.canPlay() || this.active || !this.effects || !this.settings.effects)
            return;
        const b = this.effects;
        this.schedulingCombat = true;
        try {
            for (const v of voices) {
                if (v.kind === 'tone')
                    this.tone(v.frequency, v.end, v.duration, v.level * .78, b, v.wave, v.delay);
                else
                    this.burst(v.frequency, v.duration, v.level * .78, b, v.filter, v.delay);
            }
        }
        finally {
            this.schedulingCombat = false;
        }
    }
    combatPhase(phase: VisualPhase, durationMs: number, actor?: Beast) { this.stopCombat(); this.playCombatVoices(combatVoices(phase, durationMs, actor)); }
    combatResult(result: 'victory' | 'defeat') { this.stopCombat(); this.playCombatVoices(COMBAT_SOUNDS[result]); }
    cue(kind: UiCue) {
        if (!this.canPlay() || !this.effects || this.settings.effects === 0)
            return;
        const t = this.ctx!.currentTime;
        if (kind === 'click' && t - this.lastCue < .07)
            return;
        this.lastCue = t;
        const b = this.effects;
        for (const v of UI_SOUNDS[kind]) {
            if (v.kind === 'tone')
                this.tone(v.frequency, v.end, v.duration, v.level, b, v.wave, v.delay);
            else
                this.burst(v.frequency, v.duration, v.level, b, v.filter, v.delay);
        }
    }
    private step(surface: Surface) {
        if (!this.effects || !this.settings.effects)
            return;
        const b = this.effects;
        const hz = surface === 'grass' ? 1250 : surface === 'dirt' ? 740 : 420;
        this.burst(hz, surface === 'grass' ? .115 : .095, .13, b, 'bandpass');
        if (surface === 'stone')
            this.tone(135, 74, .08, .055, b, 'triangle');
    }
    update(s: WorldSound) {
        if (!this.canPlay() || !this.active || !this.ambience || !this.ctx)
            return;
        const t = this.ctx.currentTime;
        if (s.zone !== this.lastZone) {
            this.lastZone = s.zone;
            this.remainder = 0;
            this.lastMix = -Infinity;
            this.nextAmbient = t + .7;
        }
        const foot = advanceFootstep(this.remainder, s.distance, s.paused);
        this.remainder = foot.remainder;
        if (foot.step)
            this.step(footSurface(s.zone, s.point));
        if (t - this.lastMix < .15)
            return;
        this.lastMix = t;
        const p = ambientProfile(s);
        for (const name of ['wind', 'rain', 'water', 'fire'] as const)
            this.ramp(this.loops[name]?.gain ?? null, p[name] * ((name === 'wind' || name === 'water') ? .82 + .18 * Math.sin(t * (name === 'wind' ? .65 : 1.15)) : 1), name === 'rain' || name === 'fire' ? .65 : .35);
        if (t >= this.nextAmbient && !s.paused && this.settings.ambient > 0) {
            this.nextAmbient = t + 1.9 + this.random() * 3.8;
            const b = this.ambience;
            if (p.forge > .012) {
                this.tone(730, 655, .32, p.forge * .5, b, 'triangle');
                this.tone(1100, 850, .17, p.forge * .20, b, 'sine');
            }
            else if (p.birds > .015) {
                const f = 1050 + this.random() * 450;
                this.tone(f, f * 1.45, .12, p.birds * .5, b);
                this.tone(f * 1.18, f * .9, .11, p.birds * .4, b, 'sine', .16);
            }
            else if (p.night > .015) {
                this.tone(1800, 2000, .075, p.night * .22, b, 'triangle');
                this.tone(2000, 1800, .075, p.night * .18, b, 'triangle', .1);
            }
        }
    }
    private disposeGraph() {
        this.music?.dispose();
        this.music = null;
        for (const s of this.voices)
            this.releaseVoice(s, true);
        for (const l of Object.values(this.loops)) {
            try {
                l.source.stop();
            }
            catch { }
            l.source.disconnect();
            l.gain.disconnect();
            l.filter.disconnect();
        }
        this.loops = {};
        const c = this.ctx;
        this.ambience?.disconnect();
        this.effects?.disconnect();
        this.master?.disconnect();
        this.ctx = null;
        this.master = null;
        this.ambience = null;
        this.effects = null;
        this.noise = null;
        if (c && c.state !== 'closed')
            void c.close().catch(() => { });
    }
    dispose() { this.closed = true; this.disposeGraph(); }
}
