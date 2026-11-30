import {huntReward} from '../game/loot';
import {ITEMS,type Bag,type ItemId} from '../game/inventory';
import type {Battle,Progress} from '../game/battle';
export default function LootSummary({progress,battle,bag}:{progress:Progress;battle:Battle;bag:Bag}){
 const reward=huntReward(progress,battle,bag);
 return <div className="loot-summary" aria-label="Награды за победу"><div className="loot-numbers"><span>◉ +{reward.gold} золота</span>{reward.xp>0&&<span>✦ +{reward.xp} XP</span>}{!reward.first&&<small>Повторная охота · без опыта</small>}</div><div className="loot-items">{Object.entries(reward.items).map(([id,count])=><span key={id}><b style={{color:ITEMS[id as ItemId].color}}>{ITEMS[id as ItemId].icon}</b> {ITEMS[id as ItemId].name} ×{count}</span>)}{Object.keys(reward.items).length===0&&<small>Материалы не выпали</small>}</div></div>;
}
