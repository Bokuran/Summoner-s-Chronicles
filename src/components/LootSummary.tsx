import ItemIcon from './ItemIcon';
import {huntReward} from '../game/loot';
import {ITEMS,type Bag,type ItemId} from '../game/inventory';
import {beastExperience,settleVictory} from '../game/battleRewards';
import {BEASTS,type Battle,type Progress} from '../game/battle';
export default function LootSummary({progress,battle,bag}:{progress:Progress;battle:Battle;bag:Bag}){
 const reward=huntReward(progress,battle,bag);
 const after=settleVictory(progress,battle,battle.captureRoll??1);
 const training=battle.deployed.map(id=>({id,gain:beastExperience(id,after)-beastExperience(id,progress)}));
 return <div className="loot-summary" aria-label="Награды за победу"><div className="loot-reward-heading"><span aria-hidden="true">✦</span> Трофеи победы</div><div className="loot-numbers"><span>◉ +{reward.gold} золота</span>{reward.xp>0&&<span>✦ +{reward.xp} XP призывателя</span>}{training.map(({id,gain})=>gain>0&&<small key={id}>{BEASTS[id].name} · +{gain} XP</small>)}</div><div className="loot-items">{Object.entries(reward.items).map(([id,count])=><span key={id}><ItemIcon id={id as ItemId} compact/> {ITEMS[id as ItemId].name} ×{count}</span>)}{Object.keys(reward.items).length===0&&<small>Материалы не выпали</small>}</div></div>;
}
