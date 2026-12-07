import { gearBaseId } from './equipment.ts';
import { chosenMastery, masteryOptions, MASTERY_NAMES } from './skillMastery.ts';
import { talentPower } from './beastTalents.ts';
import { MARK_NAMES, reactionHint } from './combatCombos.ts';
import { PASSIVES } from './tactics.ts';
import { DUO_ATTACK_ENERGY, BEASTS, beastMoves, beastPassive, damage, actionCost, innateCooldown, shieldFraction, type BeastId, type Action, type Beast } from './battle.ts';
import { weaponSkill, weaponTactic, withGear, type Loadout } from './equipment.ts';
const pct = (n: number) => `${Math.round(n * 100)}%`;
const points = (b: Beast, n: number) => Math.max(1, Math.round(b.hp * n));
export type HintContext = {
    actor: Beast;
    target?: Beast;
    charge?: number;
    legacy?: boolean;
};
// Estimates use the same rounding as combat. Conditional modifiers are not a promise of final HP loss.
export function passiveDetails(id: BeastId, actor: Beast = BEASTS[id], target?: Beast): string {
    if (actor.trial)
        return `${beastPassive(actor).description} Срабатывает автоматически. Создание щита подчиняется общему ограничению.`;
    const hp = (n: number) => points(actor, n), atk = (n: number) => Math.round(actor.attack * n), threshold = (n: number) => Math.floor(actor.hp * n);
    const dynamic: Partial<Record<BeastId, string>> = {
        aqua: `Каждый третий врождённый навык восстанавливает до ${hp(.08)} HP.`,
        ember: `При здоровье ${threshold(.3)} HP или ниже следующий удар усилен на 40%, один раз за бой.`,
        wisp: `Три разных врождённых навыка вызывают взрыв: ${atk(.5)} дополнительного урона до щита.`,
        sentinel: 'Отражает 3 урона за каждые 10 единиц урона, поглощённых щитом (минимум 1), если выжил.',
        spark: `Три заряда вызывают разряд: ${atk(.6)} дополнительного урона до щита. Навыки и прямые попадания по вражескому щиту дают заряд.`,
        moon: `При здоровье ${threshold(.5)} HP или ниже восстанавливает 2 HP за каждые 10 единиц фактического прямого урона по HP (с округлением).`,
        obsidian: `После Чёрного щита контратакует: ${atk(.35)} урона до щита, если выжил.`,
        cinder: `После прямого попадания, если выжил, поджигает атакующего на 2 тика.${target ? ` Горение: ${points(target, .05)} HP за тик.` : ''}`,
        thorn: 'Удар по ослабленному врагу восстанавливает 1 HP за каждые 4 единицы фактического прямого урона по HP (с округлением).',
        tide: `При первом разрушении щита прямой атакой получает регенерацию: до ${hp(.04)} HP за тик, 2 тика, если выжил.`,
        phoenix: `Огненное омовение снимает горение и кровотечение и восстанавливает до ${hp(.12)} HP, если снят хотя бы один эффект.`,
        harpy: `Прямое попадание по кровоточащему врагу вызывает дополнительный удар: ${atk(.25)} урона до щита.`,
        leviathan: `Бездна при здоровье ${threshold(.5)} HP или ниже восстанавливает до ${hp(.18)} HP один раз за бой.`,
    };
    const description = dynamic[id] ?? PASSIVES[id].description;
    return `${description} Срабатывает автоматически.${/щит/i.test(description) ? " Создание щита подчиняется общему ограничению." : ""}`;
}
export function actionDetails(id: BeastId, a: Action, gear?: Loadout, remaining = 0, enemy = false, context?: HintContext): string {
    const actor = context?.actor ?? withGear(BEASTS[id], gear), target = context?.target;
    const hit = (power: number, elemental: boolean) => target ? `Урон: ≈${damage(actor, target, power, elemental)} ед. по текущей цели без временных модификаторов.` : `Базовый урон: ${Math.round(actor.attack * power)} ед.`;
    const cooldown = (cost: number, cd: number) => `Расход: ${cost} энергии. Перезарядка: ${cd} хода.${remaining ? ` Осталось: ${remaining}.` : ''}`;
    if (a === 'attack')
        return `${hit(1, false)} Физический удар. Восстанавливает ${context?.legacy ? 1 : DUO_ATTACK_ENERGY} энергию, максимум 4. Без перезарядки.`;
    if (a === 'guard')
        return 'Базовая защита удалена в COMBAT 2.1.';
    if (a === 'weapon') {
        const w = weaponSkill(gear ?? actor.gear), tactic = weaponTactic(gear ?? actor.gear);
        return w ? `${hit(w.power * talentPower(actor, a), false)} Физический удар. ${tactic?.description ?? ''} ${(actor.gear?.weapon && gearBaseId(actor.gear.weapon) === 'hammer') || (gear?.weapon && gearBaseId(gear.weapon) === 'hammer') ? reactionHint('shatter') : (actor.gear?.weapon && gearBaseId(actor.gear.weapon) === 'fang') || (gear?.weapon && gearBaseId(gear.weapon) === 'fang') ? reactionHint('rend') : ''} ${cooldown(w.cost, w.cd)}` : 'Надень оружие в коллекции вне боя или в кузнице Эйры, чтобы открыть этот навык.';
    }
    const m = beastMoves(actor)[a], cost = actionCost(actor, a), cd = innateCooldown(actor, a);
    const mastery = chosenMastery(actor, a);
    const power = talentPower(actor, a) * m.power * (enemy && a === 'skill' ? 1.35 / 1.65 : 1) * (id === 'spark' && a === 'heavy' ? 1 + .15 * (context?.charge ?? 0) : 1);
    const effects = { burn: target ? `Горение: ${points(target, .05)} урона HP за тик (${context?.legacy ? 'в начале своего действия' : 'в конце раунда'}).` : 'Горение: периодический урон, зависит от максимального HP цели.', bleed: target ? `Кровотечение: ${points(target, .04)} урона HP за тик (${context?.legacy ? 'в начале своего действия' : 'в конце раунда'}).` : 'Кровотечение: периодический урон, зависит от максимального HP цели.', regen: `Регенерация: до ${points(actor, .04)} HP за тик (${context?.legacy ? 'в начале своего действия' : 'в конце раунда'}).`, weak: 'Ослабление: −20% прямого урона.', vulnerable: 'Уязвимость: +20% входящего прямого урона.', freeze: 'Заморозка: пропуск следующего действия; временный иммунитет.' };
    return [power > 0 ? hit(power, true) : 'Не наносит прямого урона.', id === 'dawnstag' && a === 'ward' ? 'Искра возвращения: один раз за бой воскрешает напарника, поверженного в этом бою, с 30% HP и 0 энергии; действует со следующего раунда. Если подходящей цели нет или пассивка уже потрачена, только лечение и очищение себя.' : '', m.mark ? `Накладывает «${MARK_NAMES[m.mark]}» на 3 следующих раунда.` : '', m.reaction ? reactionHint(m.reaction) : '', m.effect ? `${effects[m.effect]} Длительность: ${m.duration ?? 1} ход(а).` : '', m.shield ? `Щит: ${points(actor, shieldFraction(m.shield))} ед.; раунд применения и следующий. Не обновляется; общий запрет повторного щита на 4 полных раунда. При смене исчезает. Периодический урон проходит мимо щита.` : '', m.heal ? `Лечение: до ${points(actor, m.heal)} HP.` : '', m.pierce ? `Обходит ${pct(m.pierce)} щита.` : '', m.drain ? `Отнимает до ${m.drain} свободной энергии у врага. Уже выбранный навык защищён от истощения.` : '', m.haste ? 'Ускорение +20% на 2 следующих раунда.' : '', m.slow ? 'Замедление цели −25% на 2 следующих раунда.' : '', m.rage ? `Ярость: +${pct(m.rage)} к следующему прямому удару, до 2 следующих раундов.` : '', m.counter ? `Контратака: ${Math.round(actor.attack * m.counter)} урона до щита после следующего прямого попадания, текущий и следующий раунд.` : '', m.cleanse ? 'Снимает горение, кровотечение, ослабление, уязвимость, замедление и метки комбинаций.' : '', m.execute ? `При HP цели ≤30%: +${pct(m.execute)} урона.` : '', m.exploit ? `Урон +${pct(m.bonus ?? 0)} при отсутствии реакции и наличии статуса цели: ${{ bleed: 'кровотечение', weak: 'ослабление', vulnerable: 'уязвимость', slow: 'замедление' }[m.exploit]}.` : '', m.guard ? 'Защита: −55% входящего прямого урона до конца текущего раунда.' : '', id === 'spark' && a === 'heavy' ? 'Сила удара растёт с каждым зарядом (+15% за заряд).' : '', id === 'spark' ? 'Даёт заряд.' : '', id === 'frost' && power > 0 ? 'Учитывается для пассивки «Обморожение».' : '', id === 'fern' && a === 'ward' ? 'Активирует «Живые корни».' : '', mastery ? `Мастерство «${MASTERY_NAMES[mastery]}»: ${masteryOptions(id, a)[mastery]}` : '', cooldown(cost, cd)].filter(Boolean).join('\n');
}
