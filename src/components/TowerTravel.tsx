import { clearedTowerFloors, floorName, floorNumber, TOWER_ZONES, type Zone } from '../game/world';

type Props={zone:Zone;defeated:readonly string[];onClose:()=>void;onTravel:(floor:number)=>void};
export default function TowerTravel({zone,defeated,onClose,onTravel}:Props){
  const cleared=clearedTowerFloors(defeated),current=floorNumber(zone);
  return <aside className="overlay-panel panel fullscreen-menu tower-travel-panel" role="dialog" aria-modal="true" aria-label="Быстрое перемещение по башне">
    <div className="overlay-head"><h2>Печати перемещения</h2><button className="subtle" onClick={onClose} aria-label="Закрыть">×</button></div>
    <p>Переходи на пройденные этажи или к выходу. Здоровье и прогресс сохраняются.</p>
    <div className="tower-travel-summary"><span>Раскрыто печатей</span><strong>{cleared} / 10</strong></div>
    <button className="primary tower-exit-button" disabled={current===0} onClick={()=>onTravel(0)}>↙ {current===0?'Ты у входа':'Выйти на поляну'}</button>
    <div className="tower-floor-list">
      {Array.from({length:10},(_,i)=>i+1).map(n=>{
        const implemented=n<=TOWER_ZONES.length,here=n===current,done=n<=cleared;
        const status=here?'Ты здесь':done?'Пройден · перейти':!implemented?'Пока закрыт':n===cleared+1?'Пройди через портал':'Закрыт';
        return <button key={n} className={`tower-floor-row ${here?'current-floor':''} ${done?'cleared-floor':''}`} disabled={here||!done} onClick={()=>onTravel(n)}>
          <span className="tower-floor-number">{String(n).padStart(2,'0')}</span><span className="tower-floor-text"><strong>{implemented?floorName(TOWER_ZONES[n-1]):n===10?'Зал стража':'Не исследован'}</strong><small>{status}</small></span><span aria-hidden="true">{here?'●':done?'✓':'◇'}</span>
        </button>;
      })}
    </div>
    <small className="tower-travel-note">Первое посещение нового этажа — через обычный северный портал (E). Esc — закрыть меню.</small>
  </aside>;
}
