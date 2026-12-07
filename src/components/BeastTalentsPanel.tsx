import {GameDescription} from './GameDescription';
import {useState} from 'react';
import {beastLevelProgress,type BeastId,type Progress} from '../game/battle';
import {BEAST_TALENT_PATHS,BEAST_TALENT_INFO,MAX_BEAST_TALENT_RANK,MAX_BEAST_TALENT_POINTS,beastTalentPoints,beastTalentRanks,availableBeastTalentPoints,spentBeastTalentPoints,type BeastTalentPath} from '../game/beastTalents';
export function BeastTalentsPanel({id,progress,locked,onLearn,onReset}:{id:BeastId;progress:Progress;locked:boolean;onLearn:(path:BeastTalentPath)=>void;onReset:()=>void}){
 const [confirm,setConfirm]=useState(false);
 const level=beastLevelProgress(id,progress).level,ranks=beastTalentRanks(progress,id),points=beastTalentPoints(level),available=availableBeastTalentPoints(progress,id);
 return <section className="beast-talents ui-tab-enter" aria-label="Индивидуальные таланты зверя">
  <div className="beast-talents-heading"><div><span className="eyebrow gold">ЛИЧНОЕ РАЗВИТИЕ</span><h3>Таланты зверя</h3></div><strong aria-live="polite">{available} / {points} оч.</strong></div>
  <div className="talent-budget" aria-label={`Распределено ${spentBeastTalentPoints(ranks)} из ${points} открытых очков`}>{Array.from({length:MAX_BEAST_TALENT_POINTS},(_,i)=><span key={i} data-state={i<spentBeastTalentPoints(ranks)?'spent':i<points?'available':'locked'}>{i+1}</span>)}<small>Распределено: {spentBeastTalentPoints(ranks)} · Свободно: {available}</small></div><p className="collection-note">Одно очко за каждые 5 уровней, максимум {MAX_BEAST_TALENT_POINTS}. Выбери две ветки полностью или распределяй очки между тремя. {points<MAX_BEAST_TALENT_POINTS?`Следующее очко на ${5*(points+1)} уровне.`:'Все очки открыты.'} {locked?'Во время боя изменения недоступны.':''}</p>
  <div className="beast-talent-grid">{BEAST_TALENT_PATHS.map((path,i)=>{const info=BEAST_TALENT_INFO[path],rank=ranks[path];return <article className="beast-talent-branch" data-path={path} key={path}>
   <div className="beast-talent-title"><span aria-hidden="true">{['⚔','⛨','✦'][i]}</span><h4>{info.name}</h4><small>{rank}/{MAX_BEAST_TALENT_RANK}</small></div>
   <div className="beast-talent-ranks" aria-label={`${rank} из ${MAX_BEAST_TALENT_RANK} рангов`}>{[1,2,3].map(n=><span key={n} data-learned={rank>=n} title={`Ранг ${n}`}>{n===3?'◆':n}</span>)}</div>
   <p><GameDescription text={info.description}/></p><small>Текущий бонус: +{rank*(path==='tempo'?3:2)} {path==='power'?'АТК':path==='resilience'?'ЗАЩ':'SPD'}{rank<MAX_BEAST_TALENT_RANK?` → +${(rank+1)*(path==='tempo'?3:2)} на следующем ранге`:''}</small><small className="beast-talent-mastery" data-unlocked={rank===3}>{rank===3?'✓ ':'Ранг 3 · '}{info.mastery}</small>
   <button className="subtle" disabled={locked||!available||rank===MAX_BEAST_TALENT_RANK} onClick={()=>{setConfirm(false);onLearn(path);}}>{rank===3?'Освоено':`Изучить ранг ${rank+1}`}</button>
  </article>;})}</div>
  <p className="collection-note">Бонусы: АТК +{ranks.power*2} · Броня +{ranks.resilience*2} · SPD +{ranks.tempo*3}. Мастерства учитываются в карточке и в бою. Таланты призывателя остаются отдельными.</p>
  {confirm?<div className="beast-talent-reset"><small>Вернуть все очки этого зверя? Здоровье, опыт и вещи не изменятся.</small><button className="primary" disabled={locked} onClick={()=>{onReset();setConfirm(false);}}>Подтвердить сброс</button><button className="subtle" onClick={()=>setConfirm(false)}>Отмена</button></div>:<button className="subtle" disabled={locked||!spentBeastTalentPoints(ranks)} onClick={()=>setConfirm(true)}>Сбросить таланты</button>}
 </section>;
}
