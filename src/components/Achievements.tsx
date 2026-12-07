import {useState} from 'react';
import {PanelHeading} from './PanelHeading';
import {achievementProgress,ACHIEVEMENT_CATEGORIES,ACHIEVEMENT_CATEGORY_NAMES,type AchievementEntry,type AchievementCategory,type AchievementId} from '../game/achievements';
import type {Progress} from '../game/battle';
import type {Bag} from '../game/inventory';

// Original vector heraldry; each motif describes its own objective, with bronze/silver/gold borders.
const motifs:Record<AchievementEntry['metric'],string>={
 owned:'M18 37q-8-12-5-16 5-6 10 2l9 9 9-9q5-8 10-2 3 4-5 16L32 51Z M24 15l8-6 8 6',
 known:'M12 19q10-4 20 4 10-8 20-4v25q-10-4-20 4-10-8-20-4z M32 23v25M19 27l7 3m-7 6 7 3m12-9 7-3m-7 12 7-3',
 elements:'M32 10l7 14 15 3-11 11 2 15-13-7-13 7 2-15-11-11 15-3z M32 25v15m-7-7h14',
 legendary:'M11 21l11 9 10-16 10 16 11-9-5 24H16z M18 51h28M32 31l5 7-5 7-5-7z',
 wins:'M15 12l32 32-6 6-32-32zM49 12L17 44l6 6 32-32zM12 45l7 7M45 52l7-7',
 repeats:'M49 22a20 20 0 1 0 0 20M49 12v13H36 M32 19v13l10 7',
 tower:'M16 52V26l-5-5V12h9v8h8v-8h8v8h8v-8h9v9l-5 5v26z M27 52V36h10v16',
 echo:'M32 10l18 22-18 22-18-22z M32 10v44M14 32h36 M8 18l4 4m44-4-4 4M8 46l4-4m44 4-4-4',
 star:'M32 10l5 15 16 1-13 10 5 16-13-9-13 9 5-16-13-10 16-1z M32 6v3m22 13 4-2M6 20l4 2',
 starRepeats:'M32 12l5 14 15 6-15 5-5 15-5-15-15-5 15-6z M49 11l5 8M15 53l-5-8M47 48l-8 6M17 16l8-6',
 regions:'M12 18l13-6 14 7 13-6v33l-13 6-14-7-13 6zM25 12v33M39 19v33M31 25l5 6-5 6-5-6z',
 waypoints:'M22 51h20l-4-24H26z M23 27h18v-9l-9-8-9 8zM13 18l6 3m26 0 6-3M12 31h9m22 0h9M19 53h26',
 treasures:'M12 29q0-12 12-12h16q12 0 12 12v22H12z M12 30h40M28 27h8v13h-8zM20 39v8m24-8v8',
 contracts:'M17 12h33v33H20q-8 0-8-7V19q0-7 5-7zM20 45q-7 0-7 7h30v-7M24 21h18m-18 7h18m-18 7h11',
 gathered:'M32 52V24M32 35Q12 38 12 16q17 0 20 19M32 27q2-17 20-17 0 22-20 22M22 52h20',
 crafted:'M10 19h44v8l-12 8H23l-8-8h-5zM29 35v9l-13 8h32l-13-8v-9M38 11l7-7 9 9-7 7z',
};
export function AchievementMedal({entry}:{entry:AchievementEntry}){
 const colors=['','#c6976c','#b6d2e0','#f4ce79'];const color=colors[entry.tier];
 return <svg className="achievement-medal" viewBox="0 0 72 82" aria-hidden="true"><path d="M22 53 15 80 36 70 57 80 50 53" fill="#284652" stroke={color}/><path d="M36 2 65 19 65 51 36 68 7 51 7 19Z" fill="#112832" stroke={color} strokeWidth="2.5"/><path d="M36 7 60 21 60 48 36 63 12 48 12 21Z" fill="#203c47" stroke={color} strokeOpacity=".45"/><g transform="translate(4 3)" fill="none" stroke={color} strokeWidth="2.6" strokeLinejoin="round" strokeLinecap="round"><path d={motifs[entry.metric]}/></g>{Array.from({length:entry.tier},(_,i)=><circle key={i} cx={36+(i-(entry.tier-1)/2)*8} cy="59" r="2" fill={color}/>)}</svg>;
}
export default function Achievements({progress,bag,onClose,onTitle}:{progress:Progress;bag:Bag;onClose:()=>void;onTitle:(id:AchievementId|null)=>void}){
 const [category,setCategory]=useState<AchievementCategory|'all'>('all');const [status,setStatus]=useState<'all'|'open'|'locked'>('all');
 const entries=achievementProgress(progress,bag),earned=entries.filter(a=>a.unlocked),active=earned.find(a=>a.id===bag.achievementTitle);
 const visible=entries.filter(a=>(category==='all'||category===a.category)&&(status==='all'||(status==='open'?a.unlocked:!a.unlocked)));
 return <aside className="overlay-panel panel fullscreen-menu achievements-panel" role="dialog" aria-modal="true" aria-label="Достижения призывателя"><PanelHeading title="Зал славы" onClose={onClose}/>
 <div className="achievement-summary"><div><div className="eyebrow gold">ЛЕТОПИСЬ ПРИЗЫВАТЕЛЯ</div><h3>{earned.length} / {entries.length} достижений</h3><div className="meter" role="progressbar" aria-label="Общий прогресс достижений" aria-valuemin={0} aria-valuemax={entries.length} aria-valuenow={earned.length}><i style={{width:`${earned.length/entries.length*100}%`}}/></div><p>Засчитывается и прежний игровой прогресс.</p></div><div className="achievement-title"><div className="eyebrow gold">АКТИВНЫЙ ТИТУЛ</div><strong>{active?.title??'Призыватель'}</strong><small>Почётное звание · без боевых бонусов</small><button className="subtle" disabled={!active} onClick={()=>onTitle(null)}>Снять титул</button></div></div>
 <div className="achievement-filters"><div role="group" aria-label="Категория достижений">{(['all',...ACHIEVEMENT_CATEGORIES] as const).map(c=>{const group=c==='all'?entries:entries.filter(a=>a.category===c);return <button key={c} className={category===c?'primary':'subtle'} aria-pressed={category===c} onClick={()=>setCategory(c)}>{c==='all'?'Все':ACHIEVEMENT_CATEGORY_NAMES[c]} <small>{group.filter(a=>a.unlocked).length}/{group.length}</small></button>})}</div><label>Статус <select value={status} onChange={e=>setStatus(e.target.value as typeof status)}><option value="all">Все</option><option value="open">Полученные</option><option value="locked">В процессе</option></select></label></div>
 <div className="achievement-grid">{visible.map(a=><article className="achievement-card" data-unlocked={a.unlocked} key={a.id}><AchievementMedal entry={a}/><div className="achievement-detail"><small className="eyebrow">{ACHIEVEMENT_CATEGORY_NAMES[a.category]} · {a.unlocked?'Получено':'В процессе'}</small><h3>{a.name}</h3><p>{a.description}</p><div className="achievement-progress"><div className="meter" role="progressbar" aria-label={a.name} aria-valuemin={0} aria-valuemax={a.goal} aria-valuenow={a.count}><i style={{width:`${a.count/a.goal*100}%`}}/></div><b>{a.count}/{a.goal}</b></div><small>Титул: {a.title}</small><button className={a.unlocked&&active?.id!==a.id?'primary':'subtle'} disabled={!a.unlocked||active?.id===a.id} onClick={()=>onTitle(a.id)}>{active?.id===a.id?'Активен':a.unlocked?'Выбрать титул':'Ещё не получен'}</button></div></article>)}</div>{!visible.length&&<p className="achievement-empty">В этой категории пока нет достижений с выбранным статусом.</p>}</aside>;
}
