import {encounterPortrait} from './portraitAssets';
import {useUiExitAction} from './UiPresence';
import {useLayoutEffect,useRef,type CSSProperties} from 'react';
import {claimVictory,captureResult,type Battle,type Progress,type BeastId} from '../game/battle';
import type {Bag} from '../game/inventory';
import {rewardCardPresentation} from '../game/cardPresentation';
import {rarityColor} from '../game/rarity';
import BeastCard from './BeastCard';
import LootSummary from './LootSummary';
export default function CardReveal({progress,battle,bag,onContinue}:{progress:Progress;battle:Battle;bag:Bag;onContinue:()=>void}){
 const dialog=useRef<HTMLDialogElement>(null),button=useRef<HTMLButtonElement>(null),frame=useRef<HTMLDivElement>(null),content=useRef<HTMLDivElement>(null);
 const {closing,reduced,finish}=useUiExitAction(onContinue);
 const card=rewardCardPresentation(progress,battle);
 const rewardingRepeat=battle.enemy.trial==='star-crown'&&(bag.exploration?.starRepeats??0)<10000;
 const repeatTrial=!!battle.enemy.trial&&!!bag.exploration?.treasures.includes(battle.enemy.trial);
 useLayoutEffect(()=>{const el=dialog.current,box=frame.current,inner=content.current;if(!el||!box||!inner)return;
  el.showModal();
  // Measure untransformed content and reserve the exact scaled footprint. No scroll containers.
  const fit=()=>{const w=inner.offsetWidth,h=inner.offsetHeight;if(!w||!h)return;
   const scale=Math.min(1,Math.max(1,window.innerWidth-48)/w,Math.max(1,window.innerHeight-48)/h);
   box.style.width=`${Math.ceil(w*scale)}px`;box.style.height=`${Math.ceil(h*scale)}px`;inner.style.setProperty('--reveal-scale',String(scale));};
  fit();button.current?.focus({preventScroll:true});const observer=new ResizeObserver(fit);observer.observe(inner);window.addEventListener('resize',fit);
  return()=>{observer.disconnect();window.removeEventListener('resize',fit);if(el.open)el.close();};
 },[]);
 const color=card?.color??rarityColor(battle.enemy.rarity);
 return <dialog ref={dialog} className="card-reveal" data-ui-phase={closing?'closing':'open'} data-ui-reduced={reduced} aria-labelledby="card-reveal-title" onCancel={e=>e.preventDefault()} style={{'--card-rarity':color} as CSSProperties}>
  <div className="card-reveal-effects" aria-hidden="true"><div className="card-reveal-rays"/><div className="card-reveal-ring"/></div>
  <div className="card-reveal-frame" ref={frame}><div className="card-reveal-content" ref={content}><div className="eyebrow gold">{battle.enemy.trial?'ИСПЫТАНИЕ ПРОЙДЕНО':'✧ УСПЕШНАЯ ОХОТА ✧'}</div><h2 id="card-reveal-title">{card?'Новая карточка!':repeatTrial?'Повторная победа':'Добыча получена'}</h2><p>{card?'Зверь присоединяется к твоей коллекции':battle.enemy.name}</p>{card?<div className="card-reveal-appearance"><BeastCard id={card.id} progress={claimVictory(progress,battle)} /></div>:battle.enemy.trial?<img className="trial-victory-portrait" src={encounterPortrait(battle.enemy.id as BeastId,battle.enemy.trial)} alt={battle.enemy.name}/>:<p>{captureResult(progress,battle)==='owned'?'Карточка уже в коллекции.':'Карточка не выпала. Зверя можно встретить снова.'}</p>}{(!repeatTrial||rewardingRepeat)&&<LootSummary progress={progress} battle={battle} bag={bag}/>}<button ref={button} className="primary" disabled={closing} onClick={finish}>{card?'Забрать карточку':repeatTrial?'Вернуться на этаж':'Забрать добычу'}</button><small>{repeatTrial&&!rewardingRepeat?'Первая награда уже получена.':'Награды сохранятся, затем вернёшься в мир.'}</small></div></div>
 </dialog>;
}
