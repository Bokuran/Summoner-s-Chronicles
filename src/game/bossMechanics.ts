import type { Battle, Beast, DuoPlan } from './battle.ts';
export type BossKind = 'thorn' | 'aether' | 'cordis' | 'noctyl' | 'star';
export type BossState = {
    phase: 1 | 2 | 3;
    charge: number;
    ready: boolean;
    recovery: number;
    lastPattern: string;
    echo: number;
};
export const BOSS_RULES = {
    thorn: { title: 'Разлом корней', meter: 'Терновая печать', hint: 'Очищай терновые метки: только отмеченные цели получат кровотечение.', power: .90 },
    aether: { title: 'Небесный разлом', meter: 'Небесные печати', hint: 'Сокруши печать уроном до завершения подготовки. Удар частично пробивает щиты.', power: 1.05 },
    cordis: { title: 'Резонансный обвал', meter: 'Резонанс', hint: 'Меняй набор действий отряда: повторение ускоряет накопление резонанса.', power: 1.00 },
    star: { title: 'Коллапс созвездий', meter: 'Гравитация', hint: 'Удар отнимает 1 энергию у каждого выжившего зверя. В третьей фазе дополнительно ослабляет их на одно действие.', power: .95 },
    noctyl: { title: 'Эхо пустоты', meter: 'Эхо', hint: 'Сила эха зависит от предыдущего урона по боссу, но ограничена. Можно сорвать подготовку.', power: .85 },
} as const;
export function bossKind(beast: Beast): BossKind | undefined {
    if (beast.trial === 'thornwarden')
        return 'thorn';
    if (beast.trial === 'echo-cordis')
        return 'cordis';
    if (beast.trial === 'echo-noctyl')
        return 'noctyl';
    if (beast.trial === 'star-crown')
        return 'star';
    if (!beast.trial && beast.id === 'aether')
        return 'aether';
    return undefined;
}
export function bossPhase(hp: number, max: number): BossState['phase'] { return hp * 100 <= max * 30 ? 3 : hp * 100 <= max * 70 ? 2 : 1; }
export function bossState(b: Battle): BossState | undefined {
    if (!b.duo || !bossKind(b.enemy))
        return undefined;
    return b.boss ?? { phase: bossPhase(b.enemyHp, b.enemy.hp), charge: 0, ready: false, recovery: 0, lastPattern: '', echo: 0 };
}
export const bossChargeLimit = (phase: BossState['phase']) => phase === 1 ? 3 : 2;
export const bossInterruptDamage = (beast: Beast) => Math.max(1, Math.ceil(beast.hp * .12));
export function bossWarning(b: Battle): {
    title: string;
    detail: string;
} | undefined {
    const kind = bossKind(b.enemy), s = bossState(b);
    if (!kind || !s || b.status !== 'active')
        return undefined;
    const r = BOSS_RULES[kind];
    const meter = `${r.meter}: ${s.charge}/${bossChargeLimit(s.phase)}`;
    return { title: `Фаза ${s.phase}/3 · ${s.ready ? 'Готовит: ' + r.title : s.recovery ? 'Восстановление' : meter}`, detail: s.ready ? `Удар по всему отряду в конце порядка действий. Срыв: ${bossInterruptDamage(b.enemy)} чистого урона HP за раунд или заморозка. ${r.hint}` : r.hint };
}
export function advanceBoss(b: Battle, state: BossState, plan: DuoPlan, hp: number, acted: boolean, echoDamage: number): BossState {
    const kind = bossKind(b.enemy)!;
    const phase = Math.max(state.phase, bossPhase(hp, b.enemy.hp)) as BossState['phase'];
    const pattern = Object.values(plan).sort().join(',');
    if (state.ready)
        return { phase, charge: 0, ready: false, recovery: 1, lastPattern: pattern, echo: 0 };
    if (state.recovery)
        return { ...state, phase, recovery: state.recovery - 1, lastPattern: pattern };
    const limit = bossChargeLimit(phase);
    const gain = kind === 'cordis' ? Number(!!state.lastPattern && state.lastPattern === pattern) * 2 + Number(acted) : Number(acted);
    const charge = phase > state.phase ? limit : Math.min(limit, state.charge + gain);
    const echo = kind === 'noctyl' ? Math.min(Math.round(b.enemy.attack * .65), Math.max(state.echo, Math.round(echoDamage * .30))) : 0;
    return { phase, charge, ready: charge >= limit, recovery: 0, lastPattern: pattern, echo };
}
export function validBossState(value: unknown, b: Battle): value is BossState {
    if (!value || typeof value !== 'object' || !bossState(b))
        return false;
    const s = value as BossState;
    const bounded = (n: unknown, max: number) => typeof n === 'number' && Number.isInteger(n) && n >= 0 && n <= max;
    return [1, 2, 3].includes(s.phase) && s.phase >= bossPhase(b.enemyHp, b.enemy.hp) && bounded(s.charge, bossChargeLimit(s.phase)) && typeof s.ready === 'boolean' && s.ready === (s.charge === bossChargeLimit(s.phase)) && bounded(s.recovery, 1) && !(s.ready && s.recovery) && typeof s.lastPattern === 'string' && /^(?:(?:attack|skill|heavy|ward|weapon)(?:,(?:attack|skill|heavy|ward|weapon))?)?$/.test(s.lastPattern) && bounded(s.echo, bossKind(b.enemy) === 'noctyl' ? Math.round(b.enemy.attack * .65) : 0);
}
