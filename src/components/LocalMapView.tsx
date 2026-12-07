import {HARBOR_LAND,HARBOR_DOCKS} from '../game/harborLayout.ts';
import {hudLocation} from './worldHudModel';
import {useMemo,useState} from 'react';
import {mapLayout} from './minimapModel';
import {harborEditorRevision,encountersFor,isCity,isTower,floorNumber,type Point,type Zone} from '../game/world';
import {towerWalkable} from '../game/towerLayout.ts';
import {resourcesFor,ITEMS} from '../game/inventory';
import {WAYPOINTS,explorationLootAvailable,type Exploration} from '../game/exploration';
import {TOWER_TRIALS} from '../game/towerTrials';
import {NOCTYL_TRIAL_ID} from '../game/echoTower.ts';
import {STAR_BOSS_ID,isRoamingTrial,starBossRespawnRemaining,noctylRespawnRemaining,type LiveEncounter,type Respawns} from '../game/hunting';

export default function LocalMapView({position,live,gathered,zone,exploration,respawns,now}:{position:Point;live:readonly LiveEncounter[];gathered:string[];zone:Zone;exploration?:Exploration;respawns:Respawns;now:number}){
 const [collapsed,setCollapsed]=useState(false);
 const location=hudLocation(zone);
 const {limit,roads,surfacePatches,obstacles,npcs,gates,dungeon}=useMemo(()=>mapLayout(zone),[zone,harborEditorRevision()]);
 const city=isCity(zone),tower=isTower(zone),unit=limit*2/100;
 // Static SVG is reused across frequent position/respawn updates.
 const terrainLayer=useMemo(()=>(<svg viewBox={`${-limit} ${-limit} ${limit*2} ${limit*2}`} aria-hidden="true">
     {zone==='city'&&<><rect x={-limit} y={-limit} width={limit*2} height={limit*2} fill="#254b5b"/><rect x={HARBOR_LAND.left} y={HARBOR_LAND.north} width={HARBOR_LAND.right-HARBOR_LAND.left} height={HARBOR_LAND.south-HARBOR_LAND.north} fill="#637b52"/>{HARBOR_DOCKS.map(d=><rect key={d.x} x={d.x-d.width/2} y={d.z-d.length/2} width={d.width} height={d.length} fill="#a98a64" stroke="#d5b68b" strokeWidth={.2}/>)}</>}
     {dungeon&&<>
      {dungeon.cells.map((r,i)=><rect key={`floor-${i}`} x={r.left} y={r.north} width={r.right-r.left} height={r.south-r.north} fill={r.role==='boss'?'#636057':r.role==='passage'?'#384c69':'#485e76'}/>)}
      {dungeon.walls.map(({a,b},i)=><line key={`wall-${i}`} x1={a.x} y1={a.z} x2={b.x} y2={b.z} stroke="#adbbc9" strokeWidth={.52*unit}/>) }
     </>}
     {zone==='city'&&<defs><clipPath id="harbor-land-clip"><rect x={HARBOR_LAND.left} y={HARBOR_LAND.north} width={HARBOR_LAND.right-HARBOR_LAND.left} height={HARBOR_LAND.south-HARBOR_LAND.north}/></clipPath></defs>}
     <g clipPath={zone==='city'?'url(#harbor-land-clip)':undefined}>
     {[...roads.filter(r=>!r.material),...roads.filter(r=>r.material)].map((r,i)=><polyline key={i} points={r.points.map(p=>`${p.x},${p.z}`).join(' ')} stroke={r.material==='dirt'?'#9d7953':'#b6a583'} strokeWidth={r.width} strokeLinecap="round" strokeLinejoin="round" fill="none" opacity=".62"/>)}
     {surfacePatches.map(p=><rect key={p.id} x={p.x-p.width/2} y={p.z-p.length/2} width={p.width} height={p.length} transform={`rotate(${-p.rotation*180/Math.PI} ${p.x} ${p.z})`} fill={p.variant===2?'#637b52':p.variant===1?'#9d7953':'#b6a583'}/>)}
     </g>
     {[-.5,0,.5].map(f=><path key={f} d={`M${-limit} ${f*limit}H${limit} M${f*limit} ${-limit}V${limit}`} stroke="#b4d2b5" strokeWidth={.3*unit} opacity=".16"/>)}
     {obstacles.filter(o=>!dungeon||towerWalkable(dungeon,o,.45)).map((o,i)=>o.parts?<g key={i}>{o.parts.map((p,j)=>p.shape==='circle'?<circle key={j} cx={p.x} cy={p.z} r={p.radius} fill="#233d47"/>:<rect key={j} x={p.x-p.halfX} y={p.z-p.halfZ} width={2*p.halfX} height={2*p.halfZ} transform={`rotate(${-p.rotation*180/Math.PI} ${p.x} ${p.z})`} fill="#233d47"/>)}</g>:o.kind==='building'?<rect key={i} x={o.x-2.2} y={o.z-2.2} width="4.4" height="4.4" rx={.5} fill="#233d47" stroke="#a9aa91" strokeWidth={.55*unit}/>:<circle key={i} cx={o.x} cy={o.z} r={o.radius} fill={o.kind==='tree'?'#1d392d':o.kind==='tower'?'#8799a2':'#89938f'} opacity=".9"/>)}
    </svg>),[zone,limit,roads,surfacePatches,obstacles,dungeon,unit]);
 const marker=(p:Point)=>({left:`${(p.x+limit)/(2*limit)*100}%`,top:`${(p.z+limit)/(2*limit)*100}%`});
 const nodes=resourcesFor(zone).filter(r=>!gathered.includes(r.id));
 const waypoints=WAYPOINTS.filter(w=>w.zone===zone);
 const trials=TOWER_TRIALS.filter(trial=>trial.zone===zone&&(isRoamingTrial(trial.id)||explorationLootAvailable(trial,exploration,respawns,now)));
 const noctylLeft=zone==='echo10'?noctylRespawnRemaining(respawns,now):0;
 const mmss=(seconds:number)=>`${Math.floor(seconds/60)}:${String(seconds%60).padStart(2,'0')}`;
 return <div className="minimap" aria-label="Мини-карта">
  <div className="map-title"><span className="map-location"><strong>{location.name}</strong><small>{location.subtitle}</small></span><b aria-label="Север">С ↑</b><button type="button" className="map-toggle" aria-expanded={!collapsed} aria-label={collapsed?'Развернуть мини-карту':'Свернуть мини-карту'} onClick={()=>setCollapsed(v=>!v)}>{collapsed?'+':'−'}</button></div>
  {!collapsed&&<>
   <div className={`map-field ${city?'map-city':tower?'map-tower':'map-nature'}`}>
    {terrainLayer}
    {live.map(e=>e.trial?null:<span key={e.id} className="map-enemy" title={e.name} style={{...marker(e),background:e.color}}/>)}
    {nodes.map(r=><span key={r.id} className="map-resource" title={r.name} style={{...marker(r),background:ITEMS[r.kind].color}}/>)}
    {npcs.map(n=><span key={n.id} className="map-forge map-npc" title={`${n.name} · ${n.role}`} style={marker(n)}>✦</span>)}
    {gates.map(g=><span key={g.id} className="map-forge map-exit" title={g.label} style={marker(g)}>{g.symbol}</span>)}
    {waypoints.map(w=><span key={w.id} className={`map-waypoint ${exploration?.waypoints.includes(w.id)?'active':''}`} title={`${w.name} · ${exploration?.waypoints.includes(w.id)?'открыт':'не открыт'}`} style={marker(w)}>◈</span>)}
    {trials.map(trial=>{const ready=explorationLootAvailable(trial,exploration,respawns,now);const waiting=isRoamingTrial(trial.id)&&!ready;return <span key={trial.id} className={`map-waypoint ${ready?'active':'inactive'}`} title={waiting?`${trial.name} · вернётся через ${mmss(trial.id===STAR_BOSS_ID?starBossRespawnRemaining(respawns,now):noctylLeft)}`:trial.name} style={{...marker(trial.id===NOCTYL_TRIAL_ID?(live.find(e=>e.trial===NOCTYL_TRIAL_ID)??trial):trial.id===STAR_BOSS_ID?(live.find(e=>e.trial===STAR_BOSS_ID)??trial):trial),opacity:waiting?.55:1}}>✦</span>;})}
    <span className="map-player" title="Твоё положение" style={marker(position)}/>
   </div>
   <div className="map-legend"><span><i className="map-key-player"/> Ты</span>{encountersFor(zone).length>0&&<span><i className="map-key-beast"/> Звери</span>}<span className="gate-legend">◇ Выход{gates.length>1?'ы':''}</span>{!city&&!tower&&<span className="resource-legend">◆ Ресурсы</span>}{city&&<span>✦ Жители</span>}{waypoints.length>0&&<span>◈ Маяк</span>}{tower&&floorNumber(zone)<10&&<span>▲ Вверх</span>}</div>
  </>}
 </div>;
}
