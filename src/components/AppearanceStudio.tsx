import {useEffect,useRef,useState} from 'react';
import {APPEARANCE_DEFAULT,APPEARANCE_RANGES,APPEARANCE_PRESETS,APPEARANCE_MAX_BYTES,readAppearance,saveAppearance,encodeAppearance,decodeAppearance,sameAppearance,type Appearance} from '../game/appearanceStudio.ts';

type Props = {zone:string;preview:(settings:Appearance)=>void;onDirtyChange:(dirty:boolean)=>void};
export default function AppearanceStudio({zone,preview,onDirtyChange}:Props){
 const [saved,setSaved]=useState(()=>readAppearance(zone));
 const [draft,setDraft]=useState(saved),[message,setMessage]=useState(''),[compare,setCompare]=useState(false);
 const file=useRef<HTMLInputElement>(null),latest=useRef(saved),request=useRef(0);
 const dirty=!sameAppearance(saved,draft);
 useEffect(()=>{preview(compare?saved:draft);},[draft,saved,compare,preview]);
 useEffect(()=>{onDirtyChange(dirty);},[dirty,onDirtyChange]);
 useEffect(()=>()=>{request.current++;preview(latest.current);},[preview]);
 function replace(next:Appearance,notice=''){request.current++;setDraft(next);setCompare(false);setMessage(notice);}
 function update<K extends keyof Appearance>(key:K,value:Appearance[K]){request.current++;setDraft(s=>({...s,[key]:value}));setCompare(false);setMessage('');}
 function save(){try{const next=decodeAppearance(encodeAppearance(zone,draft),zone);saveAppearance(zone,next);latest.current=next;setSaved(next);replace(next,'Атмосфера сохранена.');}catch(e){setMessage(String(e));}}
 function exportJson(){const url=URL.createObjectURL(new Blob([encodeAppearance(zone,draft)],{type:'application/json'}));const a=document.createElement('a');a.href=url;a.download=zone+'-appearance.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}
 const range=(key:keyof typeof APPEARANCE_RANGES,label:string,step=.05)=> <label key={key}><span>{label} · <output>{draft[key].toFixed(2)}</output></span><input type="range" min={APPEARANCE_RANGES[key][0]} max={APPEARANCE_RANGES[key][1]} step={step} value={draft[key]} onChange={e=>update(key,+e.target.value)}/></label>;
 const color=(key:'groundTint'|'sunTint'|'skyTint'|'pointColor',label:string)=><label className="appearance-color"><span>{label} · {draft[key]}</span><input type="color" value={draft[key]} onChange={e=>update(key,e.target.value)}/></label>;
 return <details className="appearance-studio">
  <summary>✦ Material &amp; Lighting Studio {dirty?'· ●':''}</summary>
  <small>Настройки этой локации. Черновик виден в сцене, но хранится отдельно от расстановки. Ctrl+S применяет карту, а не атмосферу.</small>
  <h4>Пресеты атмосферы</h4><div className="appearance-actions">{([['warm','Тёплый'],['cool','Прохладный'],['mist','Туманный']] as const).map(([id,label])=><button key={id} onClick={()=>replace({...APPEARANCE_DEFAULT,...APPEARANCE_PRESETS[id]})}>{label}</button>)}</div>
  <h4>Материал земли</h4>{color('groundTint','Оттенок')}{range('groundRoughness','Шероховатость ×')}{range('groundMetalness','Металличность')}
  <h4>Освещение и атмосфера</h4>{color('sunTint','Цвет солнца')}{range('sunScale','Солнце')}{range('fillScale','Рассеянный свет')}{range('lampScale','Фонари')}{color('skyTint','Небо и туман')}{range('fogScale','Дальность тумана')}{range('exposure','Экспозиция')}
  <h4>Дополнительный источник</h4><label className="appearance-check"><input type="checkbox" checked={draft.pointEnabled} onChange={e=>update('pointEnabled',e.target.checked)}/> Точечный свет</label>
  {draft.pointEnabled&&<>{color('pointColor','Цвет')}{range('pointPower','Мощность',1)}{range('pointX','X',.5)}{range('pointZ','Z',.5)}{range('pointHeight','Высота над землёй',.5)}{range('pointRange','Дальность',.5)}</>}
  <div className="appearance-actions"><button className="appearance-save" disabled={!dirty} onClick={save}>Сохранить атмосферу</button><button disabled={!dirty} aria-pressed={compare} onClick={()=>setCompare(v=>!v)}>{compare?'Показать черновик':'Сравнить с сохранённой'}</button><button disabled={!dirty} onClick={()=>replace(saved)}>Отменить черновик</button><button onClick={()=>replace({...APPEARANCE_DEFAULT})}>Исходная атмосфера</button><button onClick={exportJson}>Экспорт JSON</button><button onClick={()=>file.current?.click()}>Импорт JSON</button></div>
  <input ref={file} type="file" accept=".json,application/json" hidden onChange={async e=>{const f=e.target.files?.[0];e.target.value='';if(!f)return;const id=++request.current;try{if(f.size>APPEARANCE_MAX_BYTES)throw Error('Файл слишком большой.');const next=decodeAppearance(await f.text(),zone);if(id===request.current)replace(next,'Импортировано как черновик.');}catch(err){if(id===request.current)setMessage(String(err));}}}/>
  <small role="status">{compare?'Сравнение: сохранённая атмосфера. ':''}{message|| (dirty?'Несохранённая атмосфера':'Атмосфера сохранена')}</small>
 </details>;
}
