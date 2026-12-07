import {actionDetails} from '../game/skillDescriptions.ts';
import {masteryOptions,type MasteryChoice} from '../game/skillMastery.ts';
import {innateCooldown,type Beast,type BeastId} from '../game/battle.ts';
import type {Innate} from '../game/tactics.ts';

export type SkillInk='damage'|'heal'|'shield'|'energy'|'positive'|'negative'|'normal';
export type SkillTextPart={text:string;kind:SkillInk};
// Presentation only: keep the canonical description verbatim, including conditional effects.
const coloredPatterns: {kind:Exclude<SkillInk,'normal'>;pattern:RegExp}[]=[
 {kind:'damage',pattern:/(?:Базовый урон|Урон):\s*≈?\d+\s*ед\.|Контратака:\s*\d+\s*урона|[+−-]?\d+(?:[.,]\d+)?%\s+(?:входящего\s+|фактического\s+)?(?:прямого\s+)?урона|[+−-]?\d+(?:[.,]\d+)?%\s+к\s+коэффициенту\s+прямого\s+урона|\d+\s+(?:дополнительного\s+|фактического\s+)?(?:прямого\s+)?урона/giu},
 {kind:'heal',pattern:/(?:Лечение|Регенерация):\s*(?:до\s+)?\d+\s*HP(?:\s+за\s+тик)?|(?:восстанавливает|восстановит|лечит|регенерацию:)\s+(?:до\s+)?\d+(?:%\s*(?:максимального\s*)?)?\s*HP|с\s+\d+%\s*(?:максимального\s+)?HP/giu},
 {kind:'shield',pattern:/Щит:\s*\d+\s*ед\.|(?:Обходит|Пробивает)\s+\d+%\s+щита/giu},
 {kind:'energy',pattern:/(?:восстанавливает|возвращает|получает|восполняет)\s+(?:до\s+)?\d+\s*(?:ед\.\s*)?энерги[ию]|\+\d+\s*энерги[ию]/giu},
 {kind:'positive',pattern:/Ускорение\s*\+\d+%|Ярость:\s*\+\d+%|\+\d+(?:[.,]\d+)?%?\s*(?:АТК|ЗАЩ|SPD|скорост[ьи]|атак[ие]|защит[ые])/giu},
 {kind:'negative',pattern:/Замедление цели\s*[−-]\d+%|[−-]\d+(?:[.,]\d+)?%?\s*(?:АТК|ЗАЩ|SPD|скорост[ьи]|атак[ие]|защит[ые])/giu},
];
export function skillTextParts(text:string):SkillTextPart[]{
 const matches=coloredPatterns.flatMap(({kind,pattern})=>Array.from(text.matchAll(pattern),m=>({start:m.index!,end:m.index!+m[0].length,kind}))).sort((a,b)=>a.start-b.start||b.end-a.end);
 const result:SkillTextPart[]=[];let cursor=0;
 for(const match of matches){if(match.start<cursor)continue;if(match.start>cursor)result.push({text:text.slice(cursor,match.start),kind:'normal'});result.push({text:text.slice(match.start,match.end),kind:match.kind});cursor=match.end;}
 if(cursor<text.length)result.push({text:text.slice(cursor),kind:'normal'});
 return result;
}
// Numeric previews are obtained from the same description and cooldown functions as battle/cards.
const metrics=[{key:'damage',label:'Урон',kind:'damage',pattern:/Базовый урон: (\d+) ед\./u},{key:'heal',label:'Лечение',kind:'heal',pattern:/Лечение: до (\d+) HP/u},{key:'shield',label:'Щит',kind:'shield',pattern:/Щит: (\d+) ед\./u}] as const;
export type SkillChange={key:string;label:string;kind:SkillInk;before:number;after:number};
export function skillUpgradeChanges(id:BeastId,slot:Innate,actor:Beast,choice:MasteryChoice):SkillChange[]{
 if(!masteryOptions(id,slot)[choice])return [];
 const candidate:Beast={...actor,skillMastery:{...actor.skillMastery,[slot]:choice}};
 const beforeText=actionDetails(id,slot,actor.gear,0,false,{actor});
 const afterText=actionDetails(id,slot,candidate.gear,0,false,{actor:candidate});
 const result:SkillChange[]=[];
 for(const metric of metrics){const before=beforeText.match(metric.pattern),after=afterText.match(metric.pattern);if(before&&after&&before[1]!==after[1])result.push({key:metric.key,label:metric.label,kind:metric.kind,before:Number(before[1]),after:Number(after[1])});}
 const before=innateCooldown(actor,slot),after=innateCooldown(candidate,slot);
 if(before!==after)result.push({key:'cooldown',label:'Перезарядка',kind:'normal',before,after});
 return result;
}
