import { changeGold } from './wallet.ts';
import { craftHistory } from './equipment.ts';
import { acceptQuest } from './quests.ts';
import type { Bag } from './inventory.ts';
import type { Progress } from './battle.ts';
import { towerCompleted } from './world.ts';
export type StoryNpc = 'mentor' | 'smith';
export const STORY_STEPS = [
    { npc: 'mentor', name: 'День призыва', goal: 'Поговори с Арденом в Рассветной гавани.', dialogue: 'Не все звери, пришедшие с башнями, враждебны. Научись доверять своему первому спутнику. Победи двух зверей на поляне, собери материалы и отнеси их Эйре.', action: 'Начать путешествие', gold: 0 },
    { npc: 'smith', name: 'Металл и доверие', goal: 'Победи Мохового лиса и Пепельного волка, изготовь любое снаряжение и поговори с Эйрой.', dialogue: 'Мой первый наставник учил: кузнец работает не с металлом, а с доверием. Снаряжение должно защищать зверя, а не сковывать его. На этой руде есть странные прожилки, похожие на руны башни. Покажи Ардену, что сможешь открыть первую печать.', action: 'Обсудить первую ковку', gold: 0 },
    { npc: 'mentor', name: 'Первая печать', goal: 'Победи двух дозорных первого этажа и вернись к Ардену.', dialogue: 'Печать откликнулась на твоего зверя. Значит, призыв связан с самой башней. В Шепчущем лесу сохранились руины с похожим знаком. Исследуй их и расскажи Эйре о дозорных леса.', action: 'Рассказать о печати', gold: 0 },
    { npc: 'smith', name: 'Эхо древних рун', goal: 'Победи Папоротникового хранителя и Лунного шакала в лесу, затем поговори с Эйрой.', dialogue: 'Я видела такой знак на старых кузнечных чертежах. Это не украшение: руна замыкает поток магии. Возможно, башня удерживает что-то, а дозорные охраняют её не случайно. Поднимись к стражу, но не забывай возвращаться живым.', action: 'Сверить знаки', gold: 0 },
    { npc: 'mentor', name: 'Хранитель печатей', goal: 'Победи Аэриона на десятом этаже и вернись к Ардену.', dialogue: 'Аэрион не разрушил печати, даже проиграв тебе. Значит, его задача не в том, чтобы остановить призывателей любой ценой. Башня удерживает силу за пределами нашего мира. Мы пока не знаем, кто её запечатал. Расскажи Эйре о короне стража.', action: 'Доложить о победе', gold: 0 },
    { npc: 'smith', name: 'Обещание у горна', goal: 'После разговора с Арденом вернись к Эйре.', dialogue: 'Рисунок на короне совпадает с моими чертежами. Оставлю их у себя и попробую восстановить недостающие линии. Ты помог мне найти след, а я помогу тебе подготовиться к следующему путешествию. Береги себя и своих зверей.', action: 'Завершить первую главу', gold: 100 },
] as const;
export const storyStep = (bag: Bag) => bag.storyStep ?? 0;
export function storyReady(step: number, bag: Bag, progress: Progress): boolean {
    const won = (...ids: string[]) => ids.every(id => progress.defeated.includes(id));
    switch (step) {
        case 0: return true;
        case 1: return won('moss', 'ember') && craftHistory(bag).length > 0;
        case 2: return won('wisp', 'sentinel');
        case 3: return won('fern', 'moon');
        case 4: return towerCompleted(progress.defeated);
        case 5: return true;
        default: return false;
    }
}
export function validStoryStep(step: unknown, bag: Bag, progress: Progress): step is number {
    return typeof step === 'number' && Number.isInteger(step) && step >= 0 && step <= STORY_STEPS.length && STORY_STEPS.slice(0, step).every((_, i) => storyReady(i, bag, progress));
}
export function advanceStory(bag: Bag, progress: Progress, npc: StoryNpc, expectedStep: number, atNpc: boolean, inBattle: boolean): Bag {
    const step = storyStep(bag), entry = STORY_STEPS[step];
    if (!atNpc || inBattle || step !== expectedStep || !entry || entry.npc !== npc || !storyReady(step, bag, progress))
        return bag;
    return changeGold({ ...(step === 0 ? acceptQuest(bag, 'initiation', true) : bag), storyStep: step + 1 }, entry.gold);
}
export function storyGold(bag: Bag): number { return STORY_STEPS.slice(0, storyStep(bag)).reduce((n, s) => n + s.gold, 0); }
