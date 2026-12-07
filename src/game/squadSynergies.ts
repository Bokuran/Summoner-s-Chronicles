import { SHIELD_ROUNDS, BEASTS, beastMoves, beastPassive, actionCost, type Beast, type BeastId, type Element, type PlayableAction } from './battle.ts';
import { MARK_NAMES, MARK_ROUNDS, REACTIONS, type ComboMark, type Reaction } from './combatCombos.ts';
import { weaponTactic, weaponSkill, type Equipment } from './equipment.ts';
import { weaponReaction } from './weaponReaction.ts';
import { shieldPassive, FIRST_HIT_BONUSES, THORN_RECOVERY, HARPY_BONUS, VULNERABLE_FACTOR } from './statusSynergies.ts';
export const STATUS_NAMES = { ...MARK_NAMES, bleed: 'Кровотечение', weak: 'Ослабление', vulnerable: 'Уязвимость', slow: 'Замедление', burn: 'Горение', energy: 'Энергия', shield: 'Щит', freeze: 'Заморозка' };
export type SynergyStatus = keyof typeof STATUS_NAMES;
export const SYNERGY_KINDS = { reaction: 'Реакция', attack: 'Усиление удара', passive: 'Пассивный навык', sustain: 'Защита и восстановление', control: 'Контроль' };
type Kind = keyof typeof SYNERGY_KINDS;
type Action = PlayableAction | 'passive';
type Step = {
    beast: BeastId;
    action: Action;
    name: string;
};
type Primer = Step & {
    status: SynergyStatus;
    duration: string;
};
type Trigger = Step & {
    status: SynergyStatus;
    kind: Kind;
    result: string;
    condition: string;
};
export type Pairing = {
    setup: Primer;
    trigger: Trigger;
};
const innateActions = ['skill', 'heavy', 'ward'] as const;
const pct = (n: number) => Math.round(n * 100);
export function actionTraits(beast: Beast, action: PlayableAction): {
    marks: (ComboMark | 'bleed')[];
    reaction?: Reaction;
} {
    if (action === 'attack')
        return { marks: [] };
    if (action === 'weapon')
        return { marks: weaponTactic(beast.gear)?.bleed ? ['bleed'] : [], reaction: weaponReaction(beast.gear) };
    const m = beastMoves(beast)[action];
    return { marks: [...(m.mark ? [m.mark] : []), ...(m.effect === 'bleed' ? ['bleed' as const] : [])], reaction: m.power > 0 ? m.reaction : undefined };
}
function catalogFor(beast: Beast) {
    const id = beast.id as BeastId;
    const primers: Primer[] = [], triggers: Trigger[] = [];
    function step(action: Action, name: string) { return { beast: id, action, name }; }
    const moves = beastMoves(beast);
    const weapon = weaponSkill(beast.gear);
    const actions: PlayableAction[] = [...innateActions];
    if (weapon?.name)
        actions.push('weapon');
    for (const action of actions) {
        const move = action === 'weapon' || action === 'attack' ? undefined : moves[action];
        const description = step(action, move?.name ?? weapon?.name ?? '');
        const traits = actionTraits(beast, action);
        const weaponData = action === 'weapon' ? weaponTactic(beast.gear) : undefined;
        for (const status of traits.marks) {
            const duration = status === 'bleed' ? `${move?.duration ?? weaponData?.bleed ?? 1} тика` : `до конца ${MARK_ROUNDS}-го следующего раунда`;
            primers.push({ ...description, status, duration });
        }
        if (move?.effect === 'vulnerable' || move?.effect === 'weak' || move?.effect === 'burn')
            primers.push({ ...description, status: move.effect, duration: `${move.duration ?? 1} ${move.effect === 'burn' ? 'тика' : 'действия цели'}` });
        if (move?.effect === 'freeze')
            primers.push({ ...description, status: 'freeze', duration: 'до следующей попытки действия цели, если у неё нет иммунитета' });
        if (move?.slow || weaponData?.slow)
            primers.push({ ...description, status: 'slow', duration: `${move?.slow ?? weaponData?.slow} раунда` });
        if (move?.shield)
            primers.push({ ...description, status: 'shield', duration: `до ${SHIELD_ROUNDS} раундов или до пробития щита` });
        if (weaponData?.exploit)
            triggers.push({ ...description, status: 'vulnerable', kind: 'attack', result: `+${pct(weaponData.exploit)}% к урону оружия`, condition: 'Цель должна оставаться уязвимой на момент удара.' });
        if (traits.reaction) {
            const rule = REACTIONS[traits.reaction];
            triggers.push({ ...description, status: rule.mark, kind: 'reaction', result: `${rule.name} · ${rule.hint}`, condition: 'Расходует статус при прямом ударе.' });
        }
        if (move?.exploit && move.bonus) {
            triggers.push({ ...description, status: move.exploit, kind: 'attack', result: `+${pct(move.bonus)}% к силе навыка`, condition: 'Статус сохраняется. Поглощающая реакция замещает этот бонус.' });
        }
        if (action === 'heavy' && move?.power)
            triggers.push({ ...description, status: 'freeze', kind: 'control', result: 'Тяжёлый удар под прикрытием заморозки', condition: 'Сначала заморозить цель до её действия. Она пропустит один ход. Множитель урона обычный.' });
        if (action === 'heavy' && move?.power)
            triggers.push({ ...description, status: 'vulnerable', kind: 'attack', result: `Уязвимость · +${pct(VULNERABLE_FACTOR - 1)}% прямого урона`, condition: 'Ударить прежде, чем цель израсходует действие уязвимости.' });
        if (action === 'heavy' && actionCost(beast, action) >= 2)
            triggers.push({ ...description, status: 'energy', kind: 'sustain', result: 'Энергия к следующему выбору', condition: 'Стоимость навыка проверяется до начала раунда.' });
    }
    const passive = step('passive', beastPassive(beast).name);
    const opening = FIRST_HIT_BONUSES[id];
    const response = shieldPassive(id);
    if (response) {
        const result = response.mode === 'reflect' ? `Отражение · ${pct(response.value)}% поглощённого урона` : response.mode === 'regen' ? `Регенерация · ${response.value} тика` : '+1 энергия';
        const condition = response.mode === 'reflect' ? 'Поглотить часть входящего прямого удара.' : 'Один раз за бой. Входящий удар должен полностью разбить щит, а зверь — выжить.';
        triggers.push({ ...passive, status: 'shield', kind: 'sustain', result, condition });
    }
    if (opening)
        triggers.push({ ...passive, status: opening.status, kind: 'passive', result: `+${pct(opening.factor - 1)}% прямого урона`, condition: 'Один раз за бой при первом подходящем ударе.' });
    if (id === 'thorn')
        triggers.push({ ...passive, status: 'weak', kind: 'sustain', result: `Лечение на ${pct(THORN_RECOVERY)}% урона по HP`, condition: 'Нанести прямой урон по HP при неполном здоровье.' });
    if (id === 'harpy')
        triggers.push({ ...passive, status: 'bleed', kind: 'passive', result: `Дополнительный удар · ${pct(HARPY_BONUS)}% АТК`, condition: 'Прямой удар должен снять HP.' });
    if (id === 'gale')
        primers.push({ ...passive, status: 'energy', duration: 'После первого подходящего действия в отряде, +1 энергия живому напарнику с неполным запасом.' });
    return { primers, triggers };
}
export function findPairings(roster: readonly BeastId[], equipment: Equipment, focus?: BeastId) {
    const data = roster.map(id => catalogFor({ ...BEASTS[id], gear: equipment[id] }));
    const triggers = data.flatMap(c => c.triggers);
    const result: Pairing[] = [];
    for (const setup of data.flatMap(c => c.primers)) {
        for (const trigger of triggers) {
            if (setup.status !== trigger.status || (setup.beast === trigger.beast && setup.action === trigger.action))
                continue;
            if (setup.status === 'freeze' && setup.beast === trigger.beast)
                continue;
            if (setup.status === 'shield' && setup.beast !== trigger.beast)
                continue;
            if (setup.beast === trigger.beast && setup.status === 'energy')
                continue;
            if (focus && setup.beast !== focus && trigger.beast !== focus)
                continue;
            result.push({ setup, trigger });
        }
    }
    return result;
}
export function filterPairings(pairs: readonly Pairing[], options: {
    status?: SynergyStatus;
    element?: Element;
    kind?: Kind;
    direction?: 'offense' | 'defense';
}) {
    return pairs.filter(({ setup, trigger }) => (!options.status || setup.status === options.status)
        && (!options.kind || trigger.kind === options.kind)
        && (!options.element || BEASTS[setup.beast].element === options.element || BEASTS[trigger.beast].element === options.element)
        && (!options.direction || (options.direction === 'defense') === (trigger.kind === 'sustain')));
}
