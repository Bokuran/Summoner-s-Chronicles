import { PanelHeading } from './PanelHeading';
import type {EchoProgress} from '../game/echoTower';
import { floorName, floorNumber, towerTravelDefinition, towerClearedCount, type Zone } from '../game/world';

type Props={zone:Zone;defeated:readonly string[];echo:EchoProgress;onClose:()=>void;onTravel:(floor:number)=>void};
export default function TowerTravel({zone,defeated,echo,onClose,onTravel}:Props){
  const tower=towerTravelDefinition(zone);
  if(!tower)return null;
  const inStar=tower.id==='star',inEcho=tower.id==='echo',zones=tower.floors;
  const cleared=towerClearedCount(tower,defeated,echo),current=floorNumber(zone);
  return <aside className="overlay-panel panel fullscreen-menu tower-travel-panel" role="dialog" aria-modal="true" aria-label="Быстрое перемещение по башне">
    <PanelHeading title={inStar?'Звёздные печати':inEcho?'Печати Башни Эха':'Печати перемещения'} onClose={onClose}/>
    <p>Переходи на пройденные этажи или к выходу. Здоровье и прогресс сохраняются.</p>
    <div className="tower-travel-summary"><span>Раскрыто печатей</span><strong>{cleared} / 10</strong></div><div className="atlas-seals tower-seals" aria-label={`Пройдено ${cleared} этажей из 10`}>{Array.from({length:10},(_,i)=><i key={i} data-cleared={i<cleared} data-current={i+1===current}>{i+1}</i>)}</div><p className="tower-next-floor">{cleared===10?'Все печати раскрыты':zones[cleared]?`Следующая печать: ${floorName(zones[cleared])}`:'Следующая печать пока закрыта'}</p>
    <button className="primary tower-exit-button" disabled={current===0} onClick={()=>onTravel(0)}>↙ {current===0?'Ты у входа':inStar?'Выйти на Сумеречный кряж':inEcho?'Выйти в Кристальную долину':'Выйти на поляну'}</button>
    <div className="tower-floor-list">
      {Array.from({length:10},(_,i)=>i+1).map(n=>{
        const implemented=n<=zones.length,here=n===current,done=n<=cleared;
        const status=here?'Ты здесь':done?'Пройден · перейти':!implemented?'Пока закрыт':n===cleared+1?'Пройди через портал':'Закрыт';
        return <button key={n} className={`tower-floor-row ${here?'current-floor':''} ${done?'cleared-floor':''}`} disabled={here||!done} onClick={()=>onTravel(n)}>
          <span className="tower-floor-number">{String(n).padStart(2,'0')}</span><span className="tower-floor-text"><strong>{implemented?floorName(zones[n-1]):n===10?'Зал стража':'Не исследован'}</strong><small>{status}</small></span><span aria-hidden="true">{here?'●':done?'✓':'◇'}</span>
        </button>;
      })}
    </div>
    <small className="tower-travel-note">Первое посещение нового этажа — через обычный северный портал (E). Esc — закрыть меню.</small>
  </aside>;
}
