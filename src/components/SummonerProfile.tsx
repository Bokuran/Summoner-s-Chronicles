import {availableTitle} from '../game/achievements';
import {BESTIARY_IDS} from '../game/bestiary';
import { PanelHeading } from './PanelHeading';
import { CHARACTER_ART } from './characterAssets';
import {useState} from 'react';
import {PATHS,PATH_INFO,MAX_RANK,SPECIALIZATION_LEVEL,emptySummoner,talentPoints,spentPoints,canSpecialize,summonerBonus,type Path} from '../game/summoner';
import {levelProgress,type Progress} from '../game/battle';
import {guildRank} from '../game/quests';
import type {Bag} from '../game/inventory';
export default function SummonerProfile({bag,progress,onClose,onLearn,onSpecialize,onReset}:{bag:Bag;progress:Progress;onClose:()=>void;onLearn:(path:Path)=>void;onSpecialize:(path:Path)=>void;onReset:()=>void}){
 const s=bag.summoner??emptySummoner(),xp=levelProgress(progress.xp),total=talentPoints(progress),spent=spentPoints(s),bonus=summonerBonus(s);
 const [confirm,setConfirm]=useState(false);
 return <aside className="overlay-panel panel fullscreen-menu summoner-panel" role="dialog" aria-modal="true" aria-label="Профиль призывателя"><PanelHeading title="Профиль призывателя" onClose={onClose} closeLabel="Закрыть профиль"/>
 <div className="summoner-summary"><div className="summoner-identity"><img className="character-profile-art" src={CHARACTER_ART.summoner} alt="Призыватель"/><div><div className="eyebrow gold">Уровень {xp.level}</div><h3>{s.specialization?PATH_INFO[s.specialization].specialization:'Призыватель'}</h3><span>{availableTitle(bag.achievementTitle,progress,bag)?.title??'Призыватель'} · </span><span>Ранг гильдии: {guildRank(bag).rank.name}</span></div></div><div><strong>{total-spent} / {total}</strong><small>Свободные очки талантов</small></div></div>
 <div className="meter" role="progressbar" aria-label="Опыт призывателя" aria-valuenow={xp.remaining} aria-valuemax={xp.required} aria-valuemin={0}><i style={{width:`${xp.remaining/xp.required*100}%`}}/></div><p>Опыт: {xp.remaining}/{xp.required} · всего {progress.xp} XP · карточки {progress.cards.length}/{BESTIARY_IDS.length} · победы {progress.defeated.length}/{BESTIARY_IDS.length-1}.</p>
 <div className="summoner-bonus"><b>Бонус команды в бою</b><span>АТК +{bonus.attack} · ЗАЩ +{bonus.defense}</span></div><p>Пассивные бонусы действуют на всех зверей команды только в бою, поверх экипировки. HP, энергия и КД не меняются. В коллекции показаны характеристики без талантов.</p>
 <h3>Таланты</h3><p>Одно очко за каждые три уровня (максимум 9). Ранги изучаются последовательно. Специализация открывается с уровня {SPECIALIZATION_LEVEL} после третьего ранга соответствующей ветви. Активна только одна специализация.</p>
 <div className="summoner-paths">{PATHS.map(path=>{const info=PATH_INFO[path],rank=s.ranks[path];return <section className="summoner-path" key={path}><h3>{info.name} <small>{rank}/{MAX_RANK}</small></h3><ol>{info.steps.map((step,i)=><li className={i<rank?'talent-learned':''} key={i}>{i<rank?'✓':'◇'} Ранг {i+1}: {step}</li>)}</ol><button className="primary" disabled={rank===MAX_RANK||spent>=total} onClick={()=>{setConfirm(false);onLearn(path);}}>{rank===MAX_RANK?'Освоено':`Изучить ранг ${rank+1}`}</button><div className="specialization"><strong>{info.specialization}</strong><small>{info.bonus}</small><button className="subtle" disabled={!canSpecialize(s,progress,path)} onClick={()=>{setConfirm(false);onSpecialize(path);}}>{s.specialization===path?'Активна':'Выбрать'}</button></div></section>;})}</div>
 <p>Перераспределение бесплатно и доступно вне боя. Оно возвращает все очки и снимает специализацию, но не сбрасывает прогресс игры.</p>{confirm?<div className="reset-actions"><button className="subtle" onClick={()=>setConfirm(false)}>Отмена</button><button className="primary" onClick={()=>{onReset();setConfirm(false);}}>Вернуть очки</button></div>:<button className="subtle" disabled={!spent} onClick={()=>setConfirm(true)}>Перераспределить таланты</button>}</aside>;
}
