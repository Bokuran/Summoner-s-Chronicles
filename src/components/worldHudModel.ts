import {floorName,floorNumber,isTower,type Zone} from '../game/world.ts';
import {isStarTower} from '../game/starTower.ts';
import {isEchoTower} from '../game/echoTower.ts';
export function hudLocation(zone:Zone):{name:string;subtitle:string}{
 if(isTower(zone))return {name:floorName(zone),subtitle:`${isStarTower(zone)?'Звёздная башня':isEchoTower(zone)?'Башня Эха':'Башня'} · этаж ${String(floorNumber(zone)).padStart(2,'0')}`};
 switch(zone){
  case 'city':return {name:'Рассветная гавань',subtitle:'Зона 02'};
  case 'forest':return {name:'Шепчущий лес',subtitle:'Зона 03'};
  case 'city2':return {name:'Лунный берег',subtitle:'Зона 04'};
  case 'grove':return {name:'Златолесье',subtitle:'Зона 06'};
  case 'ridge':return {name:'Сумеречный кряж',subtitle:'Зона 07'};
  case 'valley':return {name:'Кристальная долина',subtitle:'Зона 05'};
  default:return {name:'Поляна пробуждения',subtitle:'Зона 01'};
 }
}
export const HUD_MAIN=['squad','bestiary','inventory','journal','settings'] as const;
export const HUD_MORE=['worldMap','profile','achievements','audio','reset'] as const;
export type HudDestination=typeof HUD_MAIN[number]|typeof HUD_MORE[number]|'towerTravel'|'equipment'|'title';
export const HUD_LABELS:Record<HudDestination,string>={squad:'Отряд',bestiary:'Бестиарий',inventory:'Рюкзак',journal:'Задания',settings:'Настройки',worldMap:'Карта мира',profile:'Призыватель',achievements:'Достижения',towerTravel:'Этажи башни',audio:'Звук',reset:'Сброс прогресса',equipment:'Экипировка',title:'Главное меню'};
export function hudMore(){return HUD_MORE;}
