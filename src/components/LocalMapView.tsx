import {useMemo,useState} from 'react';
import {mapLayout} from './minimapModel';
import {isCity,isTower,floorNumber,type Point,type Zone} from '../game/world';
import {resourcesFor,ITEMS} from '../game/inventory';
import {WAYPOINTS,type Exploration} from '../game/exploration';
import type {LiveEncounter} from '../game/hunting';

export default function LocalMapView({position,live,gathered,zone,exploration}:{position:Point;live:readonly LiveEncounter[];gathered:string[];zone:Zone;exploration?:Exploration}){
 const [collapsed,setCollapsed]=useState(false);
 const {limit,roads,obstacles,npcs,gates}=useMemo(()=>mapLayout(zone),[zone]);
 const city=isCity(zone),tower=isTower(zone),unit=limit*2/100;
 const marker=(p:Point)=>({left:`${(p.x+limit)/(2*limit)*100}%`,top:`${(p.z+limit)/(2*limit)*100}%`});
 const nodes=resourcesFor(zone).filter(r=>!gathered.includes(r.id));
 const waypoints=WAYPOINTS.filter(w=>w.zone===zone);
 return <div className="minimap" aria-label="Мини-карта">
  <div className="map-title"><span>{zone==='forest'?'КАРТА ЛЕСА':city?'КАРТА ГОРОДА':tower?`ЭТАЖ ${floorNumber(zone)}`:'КАРТА ПОЛЯНЫ'}</span><b>С ↑</b><button type="button" className="map-toggle" aria-expanded={!collapsed} aria-label={collapsed?'Развернуть мини-карту':'Свернуть мини-карту'} onClick={()=>setCollapsed(v=>!v)}>{collapsed?'+':'−'}</button></div>
  {!collapsed&&<>
   <div className={`map-field ${city?'map-city':tower?'map-tower':'map-nature'}`}>
    <svg viewBox={`${-limit} ${-limit} ${limit*2} ${limit*2}`} aria-hidden="true">
     {roads.map((r,i)=><polyline key={i} points={r.points.map(p=>`${p.x},${p.z}`).join(' ')} stroke="#b6a583" strokeWidth={r.width} strokeLinecap="round" strokeLinejoin="round" fill="none" opacity=".62"/>)}
     {[-.5,0,.5].map(f=><path key={f} d={`M${-limit} ${f*limit}H${limit} M${f*limit} ${-limit}V${limit}`} stroke="#b4d2b5" strokeWidth={.3*unit} opacity=".16"/>)}
     {obstacles.map((o,i)=>o.kind==='building'?<rect key={i} x={o.x-2.2} y={o.z-2.2} width="4.4" height="4.4" rx={.5} fill="#233d47" stroke="#a9aa91" strokeWidth={.55*unit}/>:<circle key={i} cx={o.x} cy={o.z} r={o.radius} fill={o.kind==='tree'?'#1d392d':o.kind==='tower'?'#8799a2':'#89938f'} opacity=".9"/>)}
    </svg>
    {live.map(e=><span key={e.id} className="map-enemy" title={e.name} style={{...marker(e),background:e.color}}/>)}
    {nodes.map(r=><span key={r.id} className="map-resource" title={r.name} style={{...marker(r),background:ITEMS[r.kind].color}}/>)}
    {npcs.map(n=><span key={n.id} className="map-forge map-npc" title={`${n.name} · ${n.role}`} style={marker(n)}>✦</span>)}
    {gates.map(g=><span key={g.id} className="map-forge map-exit" title={g.label} style={marker(g)}>{g.symbol}</span>)}
    {waypoints.map(w=><span key={w.id} className={`map-waypoint ${exploration?.waypoints.includes(w.id)?'active':''}`} title={`${w.name} · ${exploration?.waypoints.includes(w.id)?'открыт':'не открыт'}`} style={marker(w)}>◈</span>)}
    <span className="map-player" title="Твоё положение" style={marker(position)}/>
   </div>
   <div className="map-legend"><span><i className="map-key-player"/> Ты</span>{!city&&<span><i className="map-key-beast"/> Звери</span>}<span className="gate-legend">◇ Выход{gates.length>1?'ы':''}</span>{!city&&!tower&&<span className="resource-legend">◆ Ресурсы</span>}{city&&<><span>✦ Жители</span><span>◈ Маяк</span></>}{tower&&floorNumber(zone)<10&&<span>▲ Вверх</span>}</div>
  </>}
 </div>;
}
