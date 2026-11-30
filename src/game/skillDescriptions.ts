import {MOVES,PASSIVES} from './tactics.ts';
import {BEASTS,damage,SKILL_COST,SKILL_COOLDOWN,EXTRA_RULES,type BeastId,type Action,type Beast} from './battle.ts';
import {weaponSkill,withGear,type Loadout} from './equipment.ts';
const pct=(n:number)=>`${Math.round(n*100)}%`;
const points=(b:Beast,n:number)=>Math.max(1,Math.round(b.hp*n));
export type HintContext={actor:Beast;target?:Beast;charge?:number};
// Estimates use the same rounding as combat. Conditional modifiers are not a promise of final HP loss.
export function passiveDetails(id:BeastId,actor:Beast=BEASTS[id],target?:Beast):string{
 const hp=(n:number)=>points(actor,n),atk=(n:number)=>Math.round(actor.attack*n),threshold=(n:number)=>Math.floor(actor.hp*n);
 const dynamic:Partial<Record<BeastId,string>>={
 aqua:`Каждый третий врождённый навык восстанавливает до ${hp(.08)} HP.`,
 moss:`Базовая защита даёт регенерацию: до ${hp(.06)} HP за действие, 2 действия.`,
 ember:`При здоровье ${threshold(.3)} HP или ниже следующий удар усилен на 40%, один раз за бой.`,
 wisp:`Три разных врождённых навыка вызывают взрыв: ${atk(.5)} дополнительного урона до щита.`,
 sentinel:'Отражает 3 урона за каждые 10 единиц урона, поглощённых щитом (минимум 1), если выжил.',
 spark:`Три заряда вызывают разряд: ${atk(.6)} дополнительного урона до щита. Навыки и попадания по щиту дают заряд.`,
 stone:`При здоровье ${threshold(.5)} HP или ниже после попадания создаёт щит на ${hp(.2)} ед., один раз за бой.`,
 moon:`При здоровье ${threshold(.5)} HP или ниже восстанавливает 2 HP за каждые 10 единиц фактического прямого урона по HP (с округлением).`,
 obsidian:`После базовой защиты контратакует: ${atk(.35)} урона до щита, если выжил.`,
 glacier:'При добровольной смене создаёт щит на 15% максимального HP входящего союзника, один раз за бой.',
 cinder:`После прямого попадания, если выжил, поджигает атакующего на 2 действия.${target?` Горение: ${points(target,.045)} HP за действие.`:''}`,
 thorn:'Удар по ослабленному врагу восстанавливает 1 HP за каждые 4 единицы фактического прямого урона по HP (с округлением).',
 tide:`При первом разрушении щита прямой атакой получает регенерацию: до ${hp(.06)} HP за действие, 2 действия, если выжил.`,
 phoenix:`Защитный навык снимает горение и кровотечение и восстанавливает до ${hp(.12)} HP, если снят хотя бы один эффект.`,
 quartz:`Разрушив щит врага прямым ударом, создаёт собственный щит на ${hp(.12)} ед.`,
 harpy:`Прямое попадание по кровоточащему врагу вызывает дополнительный удар: ${atk(.25)} урона до щита.`,
 aether:`При первом прямом попадании, оставившем ${threshold(.5)} HP или меньше, если выжил, снимает горение, кровотечение, ослабление и уязвимость и создаёт щит на ${hp(.30)} ед. Один раз за бой.`,
 leviathan:`Защитный навык при здоровье ${threshold(.5)} HP или ниже восстанавливает до ${hp(.18)} HP один раз за бой.`,
 };
 return `${dynamic[id]??PASSIVES[id].description} Срабатывает автоматически.`;
}
export function actionDetails(id:BeastId,a:Action,gear?:Loadout,remaining=0,enemy=false,context?:HintContext):string{
 const actor=context?.actor??withGear(BEASTS[id],gear),target=context?.target;
 const hit=(power:number,elemental:boolean)=>target?`Урон: ≈${damage(actor,target,power,elemental)} ед. по текущей цели (без щита, защиты действием и временных эффектов).`:`Базовый урон: ${Math.round(actor.attack*power)} ед. (до защиты и стихийных эффектов).`;
 const cooldown=(cost:number,cd:number)=>`Расход: ${cost} энергии. Перезарядка: ${cd} хода.${remaining?` Осталось: ${remaining}.`:''}`;
 if(a==='attack')return `${hit(1,false)} Физический удар. Восстанавливает 1 энергию, максимум 4. Без перезарядки.`;
 if(a==='guard')return `Снижает входящий прямой урон на 55% в текущем раунде. Восстанавливает ${id==='ray'?2:1} энергию. Без перезарядки.`;
 if(a==='weapon'){const w=weaponSkill(gear??actor.gear);return w?`${hit(w.power,false)} Физический удар. ${cooldown(w.cost,w.cd)}`:'Надень оружие в коллекции вне боя или в кузнице Эйры, чтобы открыть этот навык.';}
 const m=MOVES[id][a],cost=a==='skill'?SKILL_COST:EXTRA_RULES[a].cost,cd=a==='skill'?SKILL_COOLDOWN:EXTRA_RULES[a].cd;
 const power=m.power*(enemy&&a==='skill'?1.35/1.65:1)*(id==='spark'&&a==='heavy'?1+.15*(context?.charge??0):1);
 const effects={burn:target?`Горение: ${points(target,.045)} урона HP за действие цели.`:'Горение: периодический урон, зависит от максимального HP цели.',bleed:target?`Кровотечение: ${points(target,.035)} урона HP за действие цели.`:'Кровотечение: периодический урон, зависит от максимального HP цели.',regen:`Регенерация: до ${points(actor,.06)} HP за собственное действие.`,weak:'Ослабление: −25% прямого урона.',vulnerable:'Уязвимость: +25% входящего прямого урона.',freeze:'Заморозка: пропуск следующего действия; временный иммунитет.'};
 return [power>0?hit(power,true):'Не наносит прямого урона.',m.effect?`${effects[m.effect]} Длительность: ${m.duration??1} ход(а).`:'',m.shield?`Щит: ${points(actor,m.shield)} ед.; щиты не суммируются.`:'',m.heal?`Лечение: до ${points(actor,m.heal)} HP.`:'',m.pierce?`Обходит ${pct(m.pierce)} щита.`:'',m.drain?`Отнимает ${m.drain} энергии у врага.`:'',m.guard?'Защита: −55% входящего прямого урона.':'',id==='spark'&&a==='heavy'?'Сила удара растёт с каждым зарядом (+15% за заряд).':'',id==='spark'?'Даёт заряд.':'',id==='frost'&&power>0?'Учитывается для пассивки «Обморожение».':'',id==='fern'&&a==='ward'?'Активирует «Живые корни».':'',cooldown(cost,cd)].filter(Boolean).join('\n');
}
