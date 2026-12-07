import {horizonChapterOverview} from './journalModel.ts';
import { STORY_STEPS, storyReady, storyStep } from '../game/story.ts';
import type { Bag } from '../game/inventory.ts';
import type { Progress } from '../game/battle.ts';
import type { Snapshot } from '../game/save.ts';
import { NEW_GAME_START, type CityNpc, type Zone } from '../game/world.ts';

export const INTRO_PAGES = [
  { title: 'Хроники призывателя', text: 'Однажды над землями поднялись загадочные башни. Вместе с ними в наш мир пришли звери, связанные с древними печатями.' },
  { title: 'Пролог · День призыва', text: 'Рассветная гавань. Здесь начинается путь призывателя. Твой первый спутник уже рядом, а наставник Арден ждёт тебя у северных ворот.' },
] as const;

// A fresh save interrupted before accepting the first quest can resume its introduction.
// A progressed/imported character is never relocated or forced through a cinematic.
export function shouldShowIntro(s:Snapshot):boolean {
  return s.zone==='city' && !s.battle && storyStep(s.bag)===0 && s.progress.xp===0 && s.progress.defeated.length===0 && s.progress.cards.length===1 && s.progress.cards[0]==='aqua' && s.bag.crafted.length===0 && !(s.bag.quests?.accepted.length) && Math.hypot(s.position.x-NEW_GAME_START.x,s.position.z-NEW_GAME_START.z)<.1;
}
const pages=(text:string):string[]=>text.match(/[^.!?]+[.!?]+(?:\s|$)|[^.!?]+$/g)?.map(s=>s.trim()).filter(Boolean)??[text];
export function npcConversation(npc:CityNpc, zone:Zone, bag:Bag, progress:Progress){
  const step=storyStep(bag), entry=STORY_STEPS[step];
  const advance=zone==='city'&&entry?.npc===npc.id&&storyReady(step,bag,progress);
  const service=npc.id==='smith'?'Открыть кузницу':npc.id==='merchant'?'Открыть лавку':npc.id==='guild'?'Посмотреть поручения':npc.id==='inn'?'Отдых и алхимия':'Сюжет и поручения';
  let greeting:string=npc.dialogue;
  if(npc.id==='mentor'&&step>0) greeting=step>=STORY_STEPS.length?'Ты раскрыл тайну первых печатей. Теперь Рен ждёт тебя на Лунном берегу.':'Рад видеть тебя снова, призыватель. Как продвигается твоё путешествие?';
  if(npc.id==='guild'&&zone==='city2'){const horizon=horizonChapterOverview(bag,progress);if(horizon)greeting=`След Ноктиля привёл нас к карте резонанса. ${horizon.objective}`;}
  const text=advance?(step===0?[...pages(greeting),...pages(entry.dialogue)]:pages(entry.dialogue)):pages(greeting);
  return {pages:text, title:advance?entry.name:npc.role, step:advance?step:null, action:advance?entry.action:service, service, gold:advance?entry.gold:0};
}

export const npcTipKey=(zone:Zone,npc:CityNpc)=>`${zone}:${npc.id}`;
export function hasHeardNpc(bag:Bag,zone:Zone,npc:CityNpc){return !!bag.npcTips?.includes(npcTipKey(zone,npc));}
export function rememberNpc(bag:Bag,zone:Zone,npc:CityNpc):Bag {return hasHeardNpc(bag,zone,npc)?bag:{...bag,npcTips:[...(bag.npcTips??[]),npcTipKey(zone,npc)]};}
export function opensNpcService(bag:Bag,zone:Zone,npc:CityNpc,progress:Progress){return hasHeardNpc(bag,zone,npc)&&npcConversation(npc,zone,bag,progress).step===null;}
export function serviceGreeting(npc:CityNpc, zone?:Zone, bag?:Bag, progress?:Progress){
 if(npc.id==='guild'&&zone==='city2'&&bag&&progress){const horizon=horizonChapterOverview(bag,progress);if(horizon)return `След Ноктиля привёл нас к карте резонанса. ${horizon.objective}`;}
 return npc.id==='smith'?'Добро пожаловать! Выбирай рецепт или снаряжение справа.':npc.id==='inn'?'Добро пожаловать! Здесь можно отдохнуть и восстановить силы зверей.':npc.id==='merchant'?'Рад встрече! Посмотри, что есть в лавке.':npc.id==='guild'?'Посмотри доступные поручения и награды.':'Чем могу помочь, призыватель?';}
