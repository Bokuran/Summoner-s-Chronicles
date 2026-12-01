import type { BeastId, VisualPhase } from '../game/battle.ts';
import { PASSIVES, type CombatState, type Effect } from '../game/tactics.ts';

// Only describes existing state and observer events. Nothing here changes combat.
export type StatusKey=keyof CombatState;
export const STATUS_STYLE:Record<StatusKey,{icon:string;color:string;hint:string}>={
 shield:{icon:'⬡',color:'#9de9ed',hint:'Остаток щита в единицах HP.'},
 burn:{icon:'♨',color:'#ffad72',hint:'Периодический урон в начале собственного действия. Число — оставшиеся действия.'},
 bleed:{icon:'◆',color:'#ff98a8',hint:'Периодический урон в начале собственного действия. Число — оставшиеся действия.'},
 regen:{icon:'✚',color:'#9ce9aa',hint:'Восстановление HP в начале собственного действия. Число — оставшиеся действия.'},
 weak:{icon:'↓',color:'#c6b5f6',hint:'Ослабление исходящего урона. Число — оставшиеся действия.'},
 vulnerable:{icon:'⊙',color:'#ffd08a',hint:'Повышенный входящий урон. Число — оставшиеся действия.'},
 freeze:{icon:'❄',color:'#a9eaff',hint:'Следующее действие пропускается из-за заморозки.'},
 freezeLock:{icon:'◇',color:'#b8d5f1',hint:'Временная защита от повторной заморозки.'},
 charge:{icon:'ϟ',color:'#ffe385',hint:'Накопленные заряды пассивной способности.'},
 count:{icon:'●',color:'#c7b9f1',hint:'Накопленная серия для пассивной способности.'},
 mask:{icon:'◈',color:'#d2bbff',hint:'Разные применённые врождённые навыки.'},
 ready:{icon:'✦',color:'#e4c995',hint:'Подготовленная пассивная способность.'},
 guarded:{icon:'⛨',color:'#b6dce4',hint:'Активная защита 55%.'},
 used:{icon:'✓',color:'#c1ced3',hint:'Однократная пассивная способность уже использована.'},
};
export const TEMPORARY_EFFECTS=['freeze','burn','bleed','regen','weak','vulnerable'] as const satisfies readonly Effect[];
export function describeStatuses(s?:CombatState){
 if(!s)return [];
 const rows:[StatusKey,string][]=[['shield',s.shield?`Щит ${s.shield}`:''],['burn',s.burn?`Горение ${s.burn}`:''],['bleed',s.bleed?`Кровотечение ${s.bleed}`:''],['regen',s.regen?`Регенерация ${s.regen}`:''],['weak',s.weak?`Ослабление ${s.weak}`:''],['vulnerable',s.vulnerable?`Уязвимость ${s.vulnerable}`:''],['freeze',s.freeze?'Заморозка':''],['freezeLock',s.freezeLock?`Иммунитет ${s.freezeLock}`:''],['charge',s.charge?`Заряды ${s.charge}/3`:''],['count',s.count?`Серия ${s.count}`:''],['mask',s.mask?`Руны ${[1,2,4].filter(x=>s.mask&x).length}/3`:''],['ready',s.ready?'Пассивка готова':''],['guarded',s.guarded?'Защита 55%':''],['used',s.used?'Однократная пассивка использована':'']];
 return rows.filter(([,label])=>!!label).map(([key,label])=>({key,label,...STATUS_STYLE[key]}));
}
export function statusAura(s:CombatState|undefined,p:VisualPhase|undefined,side:VisualPhase['side'],hp:number){
 const ticks:readonly Effect[]=p?.side===side?p.turnEffects??[]:[];
 return TEMPORARY_EFFECTS.filter(key=>ticks.includes(key)||(hp>0&&!!s?.[key])).map(key=>({key,tick:ticks.includes(key),...STATUS_STYLE[key]}));
}
const GROUPS={heal:{icon:'✚',color:'#9ce9aa'},guard:{icon:'⬡',color:'#a9eaff'},strike:{icon:'✦',color:'#ffbc91'},energy:{icon:'ϟ',color:'#ffe385'},control:{icon:'❄',color:'#d2bbff'},switch:{icon:'↔',color:'#bce9ed'},survive:{icon:'◇',color:'#f9dfa1'},other:{icon:'✦',color:'#d9c6f7'}} as const;
export const PASSIVE_GROUP:Record<BeastId,keyof typeof GROUPS>={aqua:'heal',moss:'heal',ember:'strike',wisp:'strike',sentinel:'strike',spark:'strike',stone:'guard',gale:'switch',fern:'control',moon:'heal',obsidian:'strike',storm:'energy',frost:'control',glacier:'guard',cinder:'control',thorn:'heal',ray:'energy',tide:'heal',phoenix:'heal',quartz:'guard',harpy:'strike',scarab:'energy',eclipse:'energy',aether:'guard',iron:'control',leviathan:'heal',basalt:'survive'};
export function describePassives(lines:readonly string[]){
 return lines.map(text=>{
  const id=(Object.keys(PASSIVES) as BeastId[]).find(id=>text.endsWith(`: ${PASSIVES[id].name}!`)||text.startsWith(`${PASSIVES[id].name}:`));
  const group=id?PASSIVE_GROUP[id]:'other';
  return {text,group,...GROUPS[group]};
 });
}
