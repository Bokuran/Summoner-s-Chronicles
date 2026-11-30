import type {CSSProperties} from 'react';
import {ELEMENT_NAMES,type BeastId,type Element,type Progress} from '../game/battle';
import type {Loadout,GearUpgrades} from '../game/equipment';
import {cardPresentation} from '../game/cardPresentation';
import BeastArt from './BeastArt';
import {SkillHint} from './SkillHint';
const symbols:Record<Element,string>={water:'◈',fire:'✦',nature:'❧',lightning:'ϟ',earth:'◆',air:'❖'};
export default function BeastCard({id,progress,gear={},upgrades={},hp,compact=false}:{id:BeastId;progress:Progress;gear?:Loadout;upgrades?:GearUpgrades;hp?:number;compact?:boolean}){
 const {beast,color,skills,passive,weapon}=cardPresentation(id,progress,gear,upgrades);
 return <div className={`summon-card ${compact?'summon-card-compact':'summon-card-full'}`} data-element={beast.element} data-rarity={beast.rarity} style={{'--card-rarity':color} as CSSProperties}>
  <div className="summon-card-brand">✧ ХРОНИКИ ПРИЗЫВАТЕЛЯ ✧</div>
  <div className="summon-card-title"><strong>{beast.name}</strong><span>{beast.rarity}</span></div>
  <div className="summon-card-art"><div className="summon-card-meta"><span>{symbols[beast.element]} {ELEMENT_NAMES[beast.element]}</span><span>УР. {beast.level}</span></div><BeastArt id={id} element={beast.element} gear={gear}/></div>
  <div className="summon-card-stats"><span className="card-hp" aria-label={`Здоровье ${hp??beast.hp} из ${beast.hp}`}><small>♥ HP</small><b>{hp!==undefined&&hp!==beast.hp?`${hp}/${beast.hp}`:beast.hp}</b></span><span className="card-atk"><small>⚔ АТК</small><b>{beast.attack}</b></span><span className="card-def"><small>⛨ ЗАЩ</small><b>{beast.defense}</b></span></div>
  {!compact&&<><div className="summon-card-skills">{skills.map((s,i)=><div className="summon-card-skill" key={s.key}><span className="summon-skill-icon" aria-hidden="true">{i===2?'⛨':i===1?'✦':symbols[beast.element]}</span><div><SkillHint name={s.name} details={s.details} className="passive-hint">{s.name}</SkillHint><small>{s.summary}</small></div><div className="summon-cost"><span title="Энергия">◆ {s.cost}</span><span title="Перезарядка">КД {s.cd}</span></div></div>)}</div><div className="summon-passive"><small>✧ ПАССИВНЫЙ НАВЫК</small><SkillHint name={passive.name} details={passive.details} className="passive-hint">{passive.name}</SkillHint><p>{passive.details.replace(/ Срабатывает автоматически\.$/,'')}</p></div><div className="summon-weapon"><small>⚔ ОРУЖИЕ</small>{weapon?<SkillHint name={weapon.name} details={weapon.details} className="passive-hint">{weapon.name}</SkillHint>:<span>Нет оружия</span>}</div></>}
 </div>;
}
