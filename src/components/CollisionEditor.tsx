import {useState} from 'react';
import {MAX_COLLISION_PARTS,partOutline,type CollisionPart} from '../game/collisionShapes.ts';
import type {EditorObject} from '../game/harborEditor.ts';
import {modelAsset} from '../game/modelCatalog.ts';

type Patch=Partial<Pick<EditorObject,'collisionRadius'|'collisionParts'>>;
const clamp=(v:number,min:number,max:number)=>Math.max(min,Math.min(max,v));
export default function CollisionEditor({object,onChange}:{object:EditorObject;onChange:(patch:Patch)=>void}){
 const [index,setIndex]=useState(0);
 const parts=object.collisionParts,active=Math.min(index,(parts?.length??1)-1),part=parts?.[active];
 const radius=object.collisionRadius??modelAsset(object.variant)?.radius??2;
 const add=(shape:CollisionPart['shape'])=>{
  const r=clamp(radius,.25,5),next:CollisionPart=shape==='box'?{shape,x:0,z:0,halfX:Math.max(.125,r/Math.SQRT2),halfZ:Math.max(.125,r/Math.SQRT2),rotation:0}:{shape,x:0,z:0,radius:r};
  const all=[...(parts??[]),next];if(all.length>MAX_COLLISION_PARTS)return;setIndex(all.length-1);onChange({collisionParts:all,collisionRadius:undefined});
 };
 const change=(next:CollisionPart)=>{if(parts)onChange({collisionParts:parts.map((p,i)=>i===active?next:p)});};
 const numeric=(label:string,value:number,min:number,max:number,step:number,set:(n:number)=>void)=><label>{label}<input type="number" value={Math.round(value*1000)/1000} min={min} max={max} step={step} onChange={e=>{if(e.target.value!==''&&Number.isFinite(+e.target.value))set(clamp(+e.target.value,min,max));}}/></label>;
 const shown=parts??[{shape:'circle' as const,x:0,z:0,radius}],extent=Math.max(2,...shown.flatMap(p=>partOutline(p).flatMap(q=>[Math.abs(q.x),Math.abs(q.z)])))+.5;
 return <section className="physics-studio"><h4>Physics Studio · Коллизии</h4><small>Вид сверху, локальные размеры модели до масштабирования.</small><svg viewBox={`${-extent} ${-extent} ${extent*2} ${extent*2}`} role="img" aria-label="Контуры коллизии модели"><path d={`M${-extent} 0H${extent} M0 ${-extent}V${extent}`} stroke="#6f8287" strokeWidth={extent*.009}/>{shown.map((p,i)=><polygon key={i} points={partOutline(p).map(q=>`${q.x},${q.z}`).join(' ')} fill={i===active?'#e4b85c33':'#819c9b22'} stroke={i===active?'#f4cc82':'#91b6b5'} strokeWidth={extent*.015} onClick={()=>setIndex(i)}/>)}<circle cx="0" cy="0" r={extent*.025} fill="#e4cba3"/></svg>
 {!parts?<><p>Круговая коллизия · { (radius*object.scale).toFixed(2)} ед. в мире.</p><div className="level-editor-fields">{numeric('Базовый радиус',radius,.25,5,.05,n=>onChange({collisionRadius:n}))}</div><button onClick={()=>onChange({collisionRadius:undefined})}>Сброс радиуса</button></>:<><div className="physics-parts">{parts.map((p,i)=><button key={i} aria-pressed={i===active} onClick={()=>setIndex(i)}>{i+1} · {p.shape==='box'?'Прямоугольник':'Круг'}</button>)}</div>{part&&<div className="level-editor-fields">{numeric('Смещение X',part.x,-5,5,.1,x=>change({...part,x}))}{numeric('Смещение Z',part.z,-5,5,.1,z=>change({...part,z}))}{part.shape==='circle'?numeric('Радиус',part.radius,.25,5,.05,r=>change({...part,radius:r})):<>{numeric('Ширина X',part.halfX*2,.25,10,.1,v=>change({...part,halfX:v/2}))}{numeric('Глубина Z',part.halfZ*2,.25,10,.1,v=>change({...part,halfZ:v/2}))}{numeric('Поворот, °',part.rotation*180/Math.PI,-360,360,5,v=>change({...part,rotation:v*Math.PI/180}))}</>}</div>}<button disabled={parts.length===1} onClick={()=>{onChange({collisionParts:parts.filter((_,i)=>i!==active)});setIndex(Math.max(0,active-1));}}>Удалить выбранную фигуру</button><button onClick={()=>onChange({collisionParts:undefined,collisionRadius:undefined})}>Вернуть исходный круг</button></>}
 <div className="physics-actions"><button disabled={(parts?.length??0)>=MAX_COLLISION_PARTS} onClick={()=>add('box')}>{parts?'+ Прямоугольник':'Прямоугольник'}</button><button disabled={(parts?.length??0)>=MAX_COLLISION_PARTS} onClick={()=>add('circle')}>{parts?'+ Круг':'Составной круг'}</button></div><small>{parts?`${parts.length}/${MAX_COLLISION_PARTS} фигур. Золотые контуры в сцене показывают препятствия.`:'Можно заменить круг набором фигур. Модель не изменится.'} Радиус героя учитывается отдельно. Ctrl+Z отменяет изменения.</small></section>;
}
