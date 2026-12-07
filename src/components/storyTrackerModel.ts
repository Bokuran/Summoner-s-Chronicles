import {QUESTS} from '../game/quests.ts';
import type {Bag} from '../game/inventory.ts';
import type {Progress} from '../game/battle.ts';
import type {Zone} from '../game/world.ts';
import {REGION_NAMES} from '../game/exploration.ts';
import {storyOverview,contractList,contractDestination,questProgress,echoChapterOverview,horizonChapterOverview} from './journalModel.ts';

// Read-only projection of the journal; no new quest state or rewards.
export function storyTrackerModel(bag:Bag,progress:Progress,zone:Zone){
 const story=storyOverview(bag,progress);
 const talk=story.entry?.npc==='smith'?'Поговори с Эйрой · кузница':'Поговори с Арденом · наставник';
 const contracts=contractList(bag,progress,false,'city','current').map(({id,status})=>{
  const destination=contractDestination(id,bag,progress,zone);
  return {id,title:QUESTS[id].name,done:questProgress(id,bag,progress),total:QUESTS[id].goal,ready:status==='ready',next:destination?`${destination.label} · ${REGION_NAMES[destination.region]}`:''};
 });
 const echoChapter=!story.entry?echoChapterOverview(bag,progress):null;
 return {echoChapter,horizonChapter:echoChapter?horizonChapterOverview(bag,progress):null,step:story.step,total:story.total,title:story.entry?.name??'Первая глава завершена',
  objective:story.entry?(story.ready?`${talk}, Рассветная гавань`:story.entry.goal):'Продолжай исследование мира и поручения гильдий.',
  goals:story.ready?[]:story.goals,ready:!!story.entry&&story.ready,complete:!story.entry,
  contracts:contracts.slice(0,2),remaining:Math.max(0,contracts.length-2)};
}
