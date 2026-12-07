import { COMBO_MARKS, MARK_NAMES } from '../game/combatCombos.ts';
import type { BeastId, VisualPhase } from '../game/battle.ts';
import { PASSIVES, type CombatState, type Effect } from '../game/tactics.ts';

// Only describes existing state and observer events. Nothing here changes combat.
export type StatusKey=Exclude<keyof CombatState,'shieldRounds'|'shieldLock'|'rageRounds'|'counterRounds'>;
export const STATUS_STYLE:Record<StatusKey,{icon:string;color:string;hint:string}>={
 wet:{icon:"◈",color:"#80cbed",hint:"Молния расходует намокание: +35% прямого урона."},
 chill:{icon:"❄",color:"#b7e5ff",hint:"Скорость −15%; тяжёлый удар расходует обморожение и игнорирует 30% брони."},
 thornMark:{icon:"✿",color:"#a6dc95",hint:"Огонь расходует метку и вызывает горение на 3 тика."},
 darkMark:{icon:"☾",color:"#c8a9ff",hint:"Затмение расходует метку: +40% прямого урона."},
 shield:{icon:'⬡',color:'#9de9ed',hint:'Остаток щита в HP; число после точки — оставшиеся раунды. Щит исчезает при смене.'},
 burn:{icon:'♨',color:'#ffad72',hint:'Горение: 5% максимального HP в конце раунда (в старом одиночном бою — при своём действии). Число — оставшиеся тики.'},
 bleed:{icon:'◆',color:'#ff98a8',hint:'Кровотечение: 4% максимального HP в конце раунда (в старом одиночном бою — при своём действии). Число — оставшиеся тики.'},
 regen:{icon:'✚',color:'#9ce9aa',hint:'Регенерация: 4% максимального HP в конце раунда (в старом одиночном бою — при своём действии). Число — оставшиеся тики.'},
 weak:{icon:'↓',color:'#c6b5f6',hint:'Ослабление исходящего урона на 20%. Число — оставшиеся действия.'},
 vulnerable:{icon:'⊙',color:'#ffd08a',hint:'Повышенный входящий урон на 20%. Число — оставшиеся действия.'},
 freeze:{icon:'❄',color:'#a9eaff',hint:'Следующее действие пропускается из-за заморозки.'},
 freezeLock:{icon:'◇',color:'#b8d5f1',hint:'Временная защита от повторной заморозки.'},
 charge:{icon:'ϟ',color:'#ffe385',hint:'Накопленные заряды пассивной способности.'},
 count:{icon:'●',color:'#c7b9f1',hint:'Накопленная серия для пассивной способности.'},
 mask:{icon:'◈',color:'#d2bbff',hint:'Разные применённые врождённые навыки.'},
 haste:{icon:'↑',color:'#b8e4ed',hint:'Скорость +20% на указанное число следующих раундов.'},
 slow:{icon:'↓',color:'#a9c5ed',hint:'Скорость −25% на указанное число следующих раундов.'},
 rage:{icon:'✦',color:'#f9ba89',hint:'Бонус к следующему прямому удару; расходуется при атаке.'},
 counter:{icon:'↶',color:'#e4c995',hint:'Ответный удар после следующего прямого попадания, если зверь выживет.'},
 ready:{icon:'✦',color:'#e4c995',hint:'Подготовленная пассивная способность.'},
 guarded:{icon:'⛨',color:'#b6dce4',hint:'Активная защита 55%.'},
 used:{icon:'✓',color:'#c1ced3',hint:'Однократная пассивная способность уже использована.'},
};
export const TEMPORARY_EFFECTS=['freeze','burn','bleed','regen','weak','vulnerable'] as const satisfies readonly Effect[];
export function describeStatuses(s?:CombatState){
 if(!s)return [];
 const rows:[StatusKey,string][]=[['shield',s.shield?`Щит ${s.shield}${s.shieldRounds?` · ${s.shieldRounds} р.`:""}`:''],['burn',s.burn?`Горение ${s.burn}`:''],['bleed',s.bleed?`Кровотечение ${s.bleed}`:''],['regen',s.regen?`Регенерация ${s.regen}`:''],['weak',s.weak?`Ослабление ${s.weak}`:''],['vulnerable',s.vulnerable?`Уязвимость ${s.vulnerable}`:''],['freeze',s.freeze?'Заморозка':''],['freezeLock',s.freezeLock?`Иммунитет ${s.freezeLock}`:''],['charge',s.charge?`Заряды ${s.charge}/3`:''],['count',s.count?`Серия ${s.count}`:''],['mask',s.mask?`Руны ${[1,2,4].filter(x=>s.mask&x).length}/3`:''],['haste',s.haste?`Ускорение ${s.haste}`:''],['slow',s.slow?`Замедление ${s.slow}`:''],['rage',s.rage?`Ярость +${s.rage}%`:''],['counter',s.counter?'Контратака':''],['ready',s.ready?'Пассивка готова':''],['guarded',s.guarded?'Защита 55%':''],['used',s.used?'Однократная пассивка использована':'']];
 for(const mark of COMBO_MARKS)rows.push([mark,s[mark]?`${MARK_NAMES[mark]} ${Math.min(3,s[mark]!)}`:""]);
 return rows.filter(([,label])=>!!label).map(([key,label])=>{
  const style=STATUS_STYLE[key];
  const duration=key==='rage'&&s.rageRounds?` Осталось раундов: ${s.rageRounds}.`:key==='counter'&&s.counterRounds?` Сила ответа: ${s.counter}% АТК. Осталось раундов: ${s.counterRounds}.`:key==='shield'&&s.shieldLock?` Повторный щит заблокирован ещё на ${s.shieldLock} р.`:COMBO_MARKS.some(mark=>mark===key)?' Число у метки — оставшиеся раунды.':'';
  return {key,label,...style,hint:style.hint+duration};
 });
}
export function statusAura(s:CombatState|undefined,p:VisualPhase|undefined,side:VisualPhase['side'],hp:number){
 const ticks:readonly Effect[]=p?.side===side?p.turnEffects??[]:[];
 return TEMPORARY_EFFECTS.filter(key=>ticks.includes(key)||(hp>0&&!!s?.[key])).map(key=>({key,tick:ticks.includes(key),...STATUS_STYLE[key]}));
}
const GROUPS={heal:{icon:'✚',color:'#9ce9aa'},guard:{icon:'⬡',color:'#a9eaff'},strike:{icon:'✦',color:'#ffbc91'},energy:{icon:'ϟ',color:'#ffe385'},control:{icon:'❄',color:'#d2bbff'},switch:{icon:'↔',color:'#bce9ed'},survive:{icon:'◇',color:'#f9dfa1'},other:{icon:'✦',color:'#d9c6f7'}} as const;
export const PASSIVE_GROUP:Record<BeastId,keyof typeof GROUPS>={reedserpent: 'strike', ashowl: 'strike', auroraowl: 'strike', mistowl:'strike',sunjackal: 'strike', stormlynx: 'strike', runelynx: 'strike', amberlynx:'strike',mossstag: 'energy', frostgolem: 'energy', stargolem:'energy',dawnstag:'heal',veilram:'heal',glintnewt:'control',chimeowl:'energy',faultmole:'control',aqua:'heal',moss:'heal',ember:'strike',wisp:'strike',sentinel:'strike',spark:'strike',stone:'strike',gale:'switch',fern:'control',moon:'heal',obsidian:'strike',storm:'energy',frost:'control',glacier:'switch',cinder:'control',thorn:'heal',ray:'energy',tide:'heal',phoenix:'heal',quartz:'strike',harpy:'strike',scarab:'energy',eclipse:'energy',aether:'strike',iron:'strike',leviathan:'heal',basalt:'survive'};
export function describePassives(lines:readonly string[]){
 return lines.map(text=>{
  const id=(Object.keys(PASSIVES) as BeastId[]).find(id=>text.endsWith(`: ${PASSIVES[id].name}!`)||text.startsWith(`${PASSIVES[id].name}:`));
  const group=id?PASSIVE_GROUP[id]:'other';
  return {text,group,...GROUPS[group]};
 });
}
