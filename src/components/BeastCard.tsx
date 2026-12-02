import {beastRole,ROLE_PROFILES,roleGrowthLabel} from '../game/combatRoles';
import {useState,type CSSProperties} from 'react';
import {cardPortrait,PORTRAIT_WIDTH,PORTRAIT_HEIGHT} from './portraitAssets';
import {ELEMENT_NAMES,type BeastId,type Progress} from '../game/battle';
import type {Loadout,GearUpgrades} from '../game/equipment';
import {cardPresentation} from '../game/cardPresentation';
import BeastArt from './BeastArt';
import {SkillHint} from './SkillHint';
import {SkillIcon} from './SkillIcon';
import {cardNumber,rarityRank,ELEMENT_SIGILS as symbols} from '../game/cardIdentity';
export default function BeastCard({id,progress,gear={},upgrades={},hp,compact=false,gearPreview=false}:{id:BeastId;progress:Progress;gear?:Loadout;upgrades?:GearUpgrades;hp?:number;compact?:boolean;gearPreview?:boolean}){
 const {beast,color,skills,passive,weapon}=cardPresentation(id,progress,gear,upgrades);
 const [failedPortrait,setFailedPortrait]=useState<string|null>(null);
 const portrait=cardPortrait(id,gearPreview);
 const showPortrait=!!portrait&&portrait!==failedPortrait;
 return <div className={`summon-card ${compact?'summon-card-compact':'summon-card-full'}`} data-element={beast.element} data-rarity={beast.rarity} data-rank={rarityRank(beast.rarity)} style={{'--card-rarity':color} as CSSProperties}>
  <div className="summon-card-brand"><span>✧ ХРОНИКИ ПРИЗЫВАТЕЛЯ</span><span className="summon-card-number">{cardNumber(id)}</span></div>
  <div className="summon-card-title"><strong>{beast.name}</strong><span>{beast.rarity}<i className="summon-rarity-marks" aria-hidden="true"> {"◆".repeat(rarityRank(beast.rarity))}</i></span></div>
  <div className={`summon-card-art${showPortrait?' summon-card-illustrated':''}`}><div className="summon-card-meta"><span>{symbols[beast.element]} {ELEMENT_NAMES[beast.element]}</span><span>УР. {beast.level} · SPD {beast.speed}</span></div>{showPortrait?<img className="summon-card-portrait" src={portrait} width={PORTRAIT_WIDTH} height={PORTRAIT_HEIGHT} alt={`${beast.name} — иллюстрация`} decoding="async" loading={compact?'lazy':'eager'} onError={()=>setFailedPortrait(portrait??null)}/>:<BeastArt id={id} element={beast.element} gear={gear}/>}</div>
  <div className="summon-card-stats"><span className="card-hp" aria-label={`Здоровье ${hp??beast.hp} из ${beast.hp}`}><small>♥ HP</small><b>{hp!==undefined&&hp!==beast.hp?`${hp}/${beast.hp}`:beast.hp}</b></span><span className="card-atk"><small>⚔ АТК</small><b>{beast.attack}</b></span><span className="card-def"><small>⛨ ЗАЩ</small><b>{beast.defense}</b></span><div className="beast-role-line" title={`${ROLE_PROFILES[beastRole(id)].description} ${roleGrowthLabel(id)}`}>{ROLE_PROFILES[beastRole(id)].name}{!compact&&<small>{roleGrowthLabel(id)}</small>}</div></div>
  {!compact&&<div className="summon-card-details"><div className="summon-card-skills">{skills.map(s=><div className="summon-card-skill" key={s.key}><SkillIcon beastId={id} action={s.key} className="summon-skill-icon"/><div><SkillHint name={s.name} details={s.details} className="passive-hint">{s.name}</SkillHint><small>{s.summary}</small></div><div className="summon-cost"><span title="Энергия">◆ {s.cost}</span><span title="Перезарядка">КД {s.cd}</span></div></div>)}</div><div className="summon-passive"><small>ПАССИВНЫЙ НАВЫК</small><SkillHint name={passive.name} details={passive.details} className="passive-hint"><SkillIcon beastId={id} action="passive"/>{passive.name}</SkillHint><p>{passive.details.replace(/ Срабатывает автоматически\.$/,'')}</p></div><div className="summon-weapon"><small>ОРУЖИЕ</small>{weapon?<SkillHint name={weapon.name} details={weapon.details} className="passive-hint"><SkillIcon beastId={id} action="weapon" weapon={gear.weapon}/>{weapon.name}</SkillHint>:<span>Нет оружия</span>}</div></div>}
 </div>;
}
