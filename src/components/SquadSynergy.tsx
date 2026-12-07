import { useMemo, useState } from 'react';
import { BEASTS, ELEMENT_NAMES, type BeastId, type Element } from '../game/battle';
import { findPairings, filterPairings, STATUS_NAMES, SYNERGY_KINDS, type Pairing, type SynergyStatus } from '../game/squadSynergies';
import type { Equipment } from '../game/equipment';
import { SkillIcon } from './SkillIcon';
import { cardPortrait } from './portraitAssets';
import './squad-synergy.scss';

type Props = { explore?: boolean; team: BeastId[]; owned: readonly string[]; selected: BeastId | null; equipment: Equipment; onAssign: (slot: number, id: BeastId) => void; locked: boolean };
const roster = Object.keys(BEASTS) as BeastId[];
function Step({ step, equipment }: { step: Pairing['setup'] | Pairing['trigger']; equipment: Equipment }) {
    return <li><img src={cardPortrait(step.beast)} alt="" loading="lazy"/><div><strong>{BEASTS[step.beast].name}</strong><span><SkillIcon beastId={step.beast} action={step.action} weapon={equipment[step.beast]?.weapon}/>{step.name}</span></div></li>;
}
export default function SquadSynergy({ team, owned, selected, equipment, onAssign, locked, explore = false }: Props) {
    const [scope, setScope] = useState<'team' | 'owned' | 'all'>(explore || selected && !team.includes(selected) ? 'all' : 'team');
    const [focus, setFocus] = useState<BeastId | ''>(selected ?? '');
    const [element, setElement] = useState<Element | ''>('');
    const [status, setStatus] = useState<SynergyStatus | ''>('');
    const [kind, setKind] = useState<keyof typeof SYNERGY_KINDS | ''>('');
    const [direction, setDirection] = useState<'offense' | 'defense' | ''>('');
    const [limit, setLimit] = useState(8);
    const pairs = useMemo(() => {
        const ids = scope === 'team' ? team : scope === 'owned' ? roster.filter(id => owned.includes(id)) : roster;
        const filtered = filterPairings(findPairings(ids, equipment, focus || undefined), { status: status || undefined, element: element || undefined, kind: kind || undefined, direction: direction || undefined });
        const rank = ({setup,trigger}:Pairing) => Number(!team.includes(setup.beast)) + Number(!team.includes(trigger.beast)) + Number(!owned.includes(setup.beast))*2 + Number(!owned.includes(trigger.beast))*2;
        return filtered.sort((a,b) => rank(a)-rank(b));
    }, [team, owned, scope, focus, equipment, status, element, kind, direction]);
    return <section className="squad-editor-panel squad-summary synergy-panel" aria-label="Синергия отряда">
      <header><h3>Синергия отряда</h3></header>
      <label>Партнёры<select value={scope} onChange={e=>{setScope(e.target.value as typeof scope);setLimit(8);}}><option value="team">Текущий отряд</option><option value="owned">Полученные звери</option><option value="all">Весь бестиарий</option></select></label>
      <details className="synergy-filters"><summary>Фильтры комбинаций</summary>
        <label>Зверь<select value={focus} onChange={e=>setFocus(e.target.value as typeof focus)}><option value="">Любой зверь</option>{roster.map(id=><option key={id} value={id}>{BEASTS[id].name}</option>)}</select></label>
        <label>Статус<select value={status} onChange={e=>setStatus(e.target.value as typeof status)}><option value="">Все статусы</option>{Object.entries(STATUS_NAMES).map(([id,name])=><option key={id} value={id}>{name}</option>)}</select></label>
        <label>Стихия<select value={element} onChange={e=>setElement(e.target.value as typeof element)}><option value="">Все стихии</option>{Object.entries(ELEMENT_NAMES).map(([id,name])=><option key={id} value={id}>{name}</option>)}</select></label>
        <label>Механика<select value={kind} onChange={e=>setKind(e.target.value as typeof kind)}><option value="">Все механики</option>{Object.entries(SYNERGY_KINDS).map(([id,name])=><option key={id} value={id}>{name}</option>)}</select></label>
        <label>Назначение<select value={direction} onChange={e=>setDirection(e.target.value as typeof direction)}><option value="">Все взаимодействия</option><option value="offense">Атакующие</option><option value="defense">Защитные и ресурсные</option></select></label>
      </details>
      {!pairs.length && <p>Подходящих комбинаций нет. Выберите другой фильтр или посмотрите партнёров из бестиария.</p>}
      {scope==='team'&&<button type="button" className="subtle" onClick={()=>setScope('all')}>Подобрать партнёра</button>}
      {pairs.slice(0,limit).map(({setup,trigger})=>{
        const missing = [...new Set([setup.beast,trigger.beast])].filter(id=>!team.includes(id));
        const retained = [setup.beast,trigger.beast].find(id=>team.includes(id));
        const slot = retained === team[1] ? 0 : 1;
        return <article className="synergy-card" key={[setup.beast,setup.action,trigger.beast,trigger.action,setup.status,trigger.kind].join(':')}>
          <strong>{trigger.result}</strong><ol><Step step={setup} equipment={equipment}/><Step step={trigger} equipment={equipment}/></ol>
          <small>{STATUS_NAMES[setup.status]} · {setup.duration}. {trigger.condition}{setup.beast===trigger.beast&&setup.action!=='passive'&&trigger.action!=='passive'?' Последовательность одного зверя занимает несколько раундов.':''}</small>
          {missing.length>0&&<small>Нужны в отряде: {missing.map(id=>BEASTS[id].name+(owned.includes(id)?'':' (не получен)')).join(', ')}</small>}
          {missing.length===1&&retained&&owned.includes(missing[0])&&<button type="button" className="subtle" disabled={locked} onClick={()=>onAssign(slot,missing[0])}>Взять на место {slot+1}</button>}
        </article>;
      })}
      {pairs.length>limit&&<button className="subtle" type="button" onClick={()=>setLimit(n=>n+8)}>Ещё комбинации ({pairs.length-limit})</button>}
    </section>;
}

