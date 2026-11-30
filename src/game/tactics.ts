import type { BeastId, Action } from './battle.ts';
export type Innate = 'skill'|'heavy'|'ward';
export type Effect = 'burn'|'bleed'|'regen'|'weak'|'vulnerable'|'freeze';
export type Trait = {name:string;description:string};
export const PASSIVES:Record<BeastId,Trait>={
 aqua:{name:'Живой источник',description:'Каждый третий врождённый навык лечит 8% максимального HP.'},
 moss:{name:'Прорастание',description:'Базовая защита даёт регенерацию на 2 собственных хода.'},
 ember:{name:'Последняя искра',description:'При HP ≤30% следующий удар усилен на 40%, один раз за бой.'},
 wisp:{name:'Рунная цепь',description:'Три разных врождённых навыка вызывают взрыв (50% АТК).'},
 sentinel:{name:'Преломление',description:'Отражает 30% урона, поглощённого щитом, если выжил.'},
 spark:{name:'Перегрузка',description:'Три заряда вызывают разряд (60% АТК). Навыки и попадания по щиту дают заряд.'},
 stone:{name:'Каменное ядро',description:'При HP ≤50% после попадания получает щит 20% HP, один раз за бой.'},
 gale:{name:'Попутный ветер',description:'Первый добровольный уход в резерв не тратит ход.'},
 fern:{name:'Живые корни',description:'После защитного навыка ослабляет следующего прямого атакующего на 2 хода.'},
 moon:{name:'Лунный резонанс',description:'При HP ≤50% лечится на 20% прямого урона по HP.'},
 obsidian:{name:'Чёрное зеркало',description:'После базовой защиты контратакует на 35% АТК, если выжил.'},
 storm:{name:'Разряд нервов',description:'Каждый третий врождённый удар отнимает 1 энергию у врага.'},
 frost:{name:'Обморожение',description:'Два последовательных врождённых попадания замораживают на 1 действие.'},
 glacier:{name:'Северное крыло',description:'При добровольном уходе в резерв даёт входящему союзнику щит 15% HP (раз за бой).'},
 cinder:{name:'Расплавленная кровь',description:'После прямого попадания, если выжил, поджигает атакующего на 2 хода.'},
 thorn:{name:'Терновый пир',description:'Прямой урон по ослабленному врагу лечит на 25% фактического урона по HP.'},
 ray:{name:'Грозовой резерв',description:'Базовая защита восстанавливает дополнительную единицу энергии (до 4).'},
 tide:{name:'Панцирь прилива',description:'При первом разрушении щита прямой атакой получает регенерацию на 2 собственных хода, если выжил.'},
 phoenix:{name:'Очищающий огонь',description:'Защитный навык снимает горение и кровотечение и лечит 12% HP, если снят хотя бы один эффект.'},
 quartz:{name:'Кварцевый отзвук',description:'Разрушив щит врага прямым ударом, получает щит 12% собственного HP.'},
 harpy:{name:'Запах крови',description:'Прямое попадание по кровоточащему врагу вызывает дополнительный удар 25% АТК.'},
 scarab:{name:'Аварийный заряд',description:'При потере HP от прямого удара с нулевой энергией восстанавливает 2 энергии один раз за бой.'},
 eclipse:{name:'Печать затмения',description:'Первый прямой удар по уязвимому врагу с потерей HP возвращает 2 энергии (один раз за бой).'},
 aether:{name:'Пробуждение печати',description:'При первом прямом попадании, оставившем HP ≤50%, если выжил, снимает горение, кровотечение, ослабление и уязвимость и создаёт щит 30% максимального HP. Один раз за бой.'},
 iron:{name:'Железный отпор',description:'Первый прямой удар по HP во время собственной защиты накладывает на атакующего уязвимость на 2 действия, если минотавр выжил.'},
 leviathan:{name:'Глубинное дыхание',description:'Защитный навык при HP ≤50% лечит 18% HP один раз за бой.'},
 basalt:{name:'Древняя чешуя',description:'Один раз за бой переживает смертельный удар с 1 HP.'},
};
type Move={name:string;description:string;power:number;effect?:Effect;duration?:number;shield?:number;heal?:number;pierce?:number;drain?:number;charge?:number;guard?:boolean};
const m=(name:string,description:string,power:number,extra:Partial<Move>={}):Move=>({name,description,power,...extra});
// Durations count the recipient's own turns; shield is a single non-stacking pool.
export const MOVES:Record<BeastId,Record<Innate,Move>>={
 aqua:{skill:m('Лазурная волна','Стихийный удар',1.65),heavy:m('Прилив','Удар + регенерация',1.85,{effect:'regen',duration:2}),ward:m('Водный покров','Удар + защита 55%',.8,{guard:true})},
 moss:{skill:m('Лесной импульс','Удар + регенерация',1.3,{effect:'regen',duration:2}),heavy:m('Дикие корни','Удар + ослабление',1.8,{effect:'weak',duration:2}),ward:m('Лиственный щит','Щит 18% HP',0,{shield:.18})},
 ember:{skill:m('Пламенный клык','Удар + горение',1.35,{effect:'burn',duration:2}),heavy:m('Огненный шторм','Мощный удар + горение',1.9,{effect:'burn',duration:3}),ward:m('Жаркий покров','Удар + защита 55%',.8,{guard:true})},
 wisp:{skill:m('Рунная печать','Удар + уязвимость',1.4,{effect:'vulnerable',duration:2}),heavy:m('Взрыв печати','Мощный удар',2.1),ward:m('Рунная завеса','Щит 14% HP + слабый удар',.55,{shield:.14})},
 sentinel:{skill:m('Кристальный луч','Удар + щит 10% HP',1.2,{shield:.1}),heavy:m('Кристальный прилив','Мощный удар + щит 12% HP',1.7,{shield:.12}),ward:m('Гранёный щит','Щит 25% HP',0,{shield:.25})},
 spark:{skill:m('Грозовой разряд','Удар + заряд',1.55),heavy:m('Громовой раскат','Удар, +15% силы за заряд',1.9),ward:m('Статический купол','Щит 18% HP + заряд',0,{shield:.18})},
 stone:{skill:m('Каменный кулак','Удар, пробивает 50% щита',1.55,{pierce:.5}),heavy:m('Обвал','Удар + уязвимость',1.8,{effect:'vulnerable',duration:2}),ward:m('Каменный панцирь','Щит 28% HP',0,{shield:.28})},
 gale:{skill:m('Режущий вихрь','Удар + кровотечение',1.35,{effect:'bleed',duration:2}),heavy:m('Ураган','Удар + ослабление',1.85,{effect:'weak',duration:2}),ward:m('Ветряная завеса','Удар + защита 55%',.8,{guard:true})},
 fern:{skill:m('Шипастая лоза','Удар + кровотечение',1.35,{effect:'bleed',duration:2}),heavy:m('Захват корнями','Удар + ослабление',1.7,{effect:'weak',duration:3}),ward:m('Покров папоротника','Щит 22% HP + живые корни',0,{shield:.22})},
 moon:{skill:m('Лунный клык','Удар + кровотечение',1.45,{effect:'bleed',duration:2}),heavy:m('Лунный импульс','Удар + лечение 10% HP',1.65,{heal:.1}),ward:m('Серебряная завеса','Щит 22% HP',0,{shield:.22})},
 obsidian:{skill:m('Чёрный осколок','Удар, пробивает 50% щита',1.55,{pierce:.5}),heavy:m('Обсидиановый обвал','Удар + уязвимость',1.8,{effect:'vulnerable',duration:3}),ward:m('Чёрный щит','Щит 24% HP',0,{shield:.24})},
 storm:{skill:m('Разряд василиска','Удар, −1 энергия врага',1.35,{drain:1}),heavy:m('Грозовой каскад','Удар + ослабление',1.9,{effect:'weak',duration:2}),ward:m('Буревой купол','Удар + щит 12% HP',.6,{shield:.12})},
 frost:{skill:m('Ледяной коготь','Удар + обморожение',1.5),heavy:m('Ледяной обвал','Удар + обморожение',1.95),ward:m('Морозная завеса','Удар + защита 55%',.75,{guard:true})},
 glacier:{skill:m('Северный порыв','Удар + ослабление',1.4,{effect:'weak',duration:2}),heavy:m('Снежная буря','Удар + заморозка',1.65,{effect:'freeze',duration:1}),ward:m('Северный щит','Щит 24% HP',0,{shield:.24})},
 cinder:{skill:m('Магмовый плевок','Удар + горение',1.4,{effect:'burn',duration:2}),heavy:m('Лавовый выброс','Удар + горение',1.85,{effect:'burn',duration:3}),ward:m('Пламенный барьер','Щит 15% HP + горение врага',0,{shield:.15,effect:'burn',duration:2})},
 thorn:{skill:m('Терновый выпад','Удар + ослабление',1.45,{effect:'weak',duration:2}),heavy:m('Рогатая буря','Удар + кровотечение',1.85,{effect:'bleed',duration:2}),ward:m('Лесная корона','Щит 24% HP',0,{shield:.24})},
 ray:{skill:m('Дуговой импульс','Удар + отнимает 1 энергию',1.4,{drain:1}),heavy:m('Небесный разлом','Удар + уязвимость',1.85,{effect:'vulnerable',duration:2}),ward:m('Грозовая завеса','Удар + защита 55%',.7,{guard:true})},
 tide:{skill:m('Прибой панциря','Удар, пробивает 45% щита',1.5,{pierce:.45}),heavy:m('Глубинный вал','Удар + ослабление',1.8,{effect:'weak',duration:2}),ward:m('Океанская крепость','Щит 30% HP',0,{shield:.30})},
 phoenix:{skill:m('Искры возрождения','Удар + горение',1.4,{effect:'burn',duration:2}),heavy:m('Солнечное перо','Удар + уязвимость',1.95,{effect:'vulnerable',duration:2}),ward:m('Огненное омовение','Щит 18% HP',0,{shield:.18})},
 quartz:{skill:m('Кварцевый таран','Удар, пробивает 35% щита',1.6,{pierce:.35}),heavy:m('Разлом кристалла','Удар + уязвимость',1.9,{effect:'vulnerable',duration:2}),ward:m('Кварцевая броня','Щит 26% HP',0,{shield:.26})},
 harpy:{skill:m('Когти шторма','Удар + кровотечение',1.45,{effect:'bleed',duration:2}),heavy:m('Рваный вихрь','Мощный удар',2.05),ward:m('Взмах крыла','Удар + защита 55%',.75,{guard:true})},
 scarab:{skill:m('Искровой рог','Удар + отнимает 1 энергию',1.45,{drain:1}),heavy:m('Электрическая дуга','Удар + ослабление',1.85,{effect:'weak',duration:2}),ward:m('Зарядный кокон','Щит 24% HP',0,{shield:.24})},
 eclipse:{skill:m('Коготь сумерек','Удар + уязвимость',1.45,{effect:'vulnerable',duration:2}),heavy:m('Затмение','Удар + кровотечение',1.85,{effect:'bleed',duration:2}),ward:m('Покров тени','Щит 24% HP',0,{shield:.24})},
 aether:{skill:m('Копьё эфира','Удар, пробивает 60% щита',1.55,{pierce:.6}),heavy:m('Разлом небес','Мощный удар + уязвимость',2.05,{effect:'vulnerable',duration:2}),ward:m('Корона печатей','Щит 24% HP + защита 55%',0,{shield:.24,guard:true})},
 iron:{skill:m('Стальной рог','Удар, пробивает 50% щита',1.5,{pierce:.5}),heavy:m('Удар наковальни','Удар + ослабление',1.9,{effect:'weak',duration:2}),ward:m('Железная стойка','Щит 30% HP + защита 55%',0,{shield:.30,guard:true})},
 leviathan:{skill:m('Водоворот','Удар + ослабление',1.45,{effect:'weak',duration:2}),heavy:m('Давление глубин','Удар, пробивает 40% щита',1.95,{pierce:.4}),ward:m('Бездна','Щит 25% HP',0,{shield:.25})},
 basalt:{skill:m('Базальтовый клык','Удар, пробивает 70% щита',1.6,{pierce:.7}),heavy:m('Базальтовый обвал','Удар + уязвимость',1.95,{effect:'vulnerable',duration:2}),ward:m('Каменная крепость','Щит 32% HP',0,{shield:.32})},
};
export type CombatState={shield:number;burn:number;bleed:number;regen:number;weak:number;vulnerable:number;freeze:number;freezeLock:number;charge:number;count:number;mask:number;used:boolean;ready:boolean;guarded:boolean};
export type Tactics={allies:Partial<Record<BeastId,CombatState>>;enemy:CombatState;enemyEnergy:number;enemyCd:Partial<Record<Innate,number>>};
export const emptyCombat=():CombatState=>({shield:0,burn:0,bleed:0,regen:0,weak:0,vulnerable:0,freeze:0,freezeLock:0,charge:0,count:0,mask:0,used:false,ready:false,guarded:false});
export const isInnate=(a:Action):a is Innate=>a==='skill'||a==='heavy'||a==='ward';
export const combatLabels=(s?:CombatState):string[]=>s?[s.shield?`Щит ${s.shield}`:'',s.burn?`Горение ${s.burn}`:'',s.bleed?`Кровотечение ${s.bleed}`:'',s.regen?`Регенерация ${s.regen}`:'',s.weak?`Ослабление ${s.weak}`:'',s.vulnerable?`Уязвимость ${s.vulnerable}`:'',s.freeze?'Заморозка':'',s.freezeLock?`Иммунитет ${s.freezeLock}`:'',s.charge?`Заряды ${s.charge}/3`:'',s.count?`Серия ${s.count}`:'',s.mask?`Руны ${[1,2,4].filter(x=>s.mask&x).length}/3`:'',s.ready?'Пассивка готова':'',s.guarded?'Защита 55%':'',s.used?'Однократная пассивка использована':''].filter(Boolean):[];
export function validCombat(raw:unknown,maxHp:number):raw is CombatState {if(!raw||typeof raw!=='object'||Array.isArray(raw))return false;const s=raw as Record<string,unknown>,limits={shield:maxHp,burn:3,bleed:3,regen:2,weak:3,vulnerable:3,freeze:1,freezeLock:3,charge:2,count:2,mask:7};return Object.keys(s).length===14&&Object.entries(limits).every(([k,max])=>typeof s[k]==='number'&&Number.isInteger(s[k])&&Number(s[k])>=0&&Number(s[k])<=max)&&typeof s.used==='boolean'&&typeof s.ready==='boolean'&&typeof s.guarded==='boolean';}
