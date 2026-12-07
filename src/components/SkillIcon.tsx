import {useState,type CSSProperties} from 'react';
import {usesVectorWard,usesVectorSkill} from './skillRasterPolicy';
import {gearBaseId,type GearId} from '../game/equipment';
import {type SkillIconAction,type SkillIconMotif} from './skillIconModel';
import {ART_PATHS,skillArtwork,type ArtMark} from './skillArtwork';
import {passiveArtwork} from './passiveArtwork';
import {trialMoveArtwork} from './trialMoveArtwork';
import './skillIcon.scss';

const artworkFiles=import.meta.glob('../assets/skills/*.webp',{eager:true,query:'?url',import:'default'}) as Record<string,string>;
const trialArtworkFiles=import.meta.glob('../assets/trial-skills/*.webp',{eager:true,query:'?url',import:'default'}) as Record<string,string>;
const glyphPaths:Record<SkillIconMotif,string>={
 wave:'M3 15c3 .3 4-5 9-5 4 0 5 3 9 2-2 5-6 7-10 6M3 19c3 1 5-1 7-2 4-1 6 2 10 0M6 9c2-3 5-4 8-3',
 leaf:'M5 19 18 6M7 16C3 6 12 4 20 4c0 9-6 15-13 12Zm4-3V8m3 2h4',
 flame:'M12 3c4 4 2 7 5 8l2-3c3 5 2 12-7 12-6 0-9-5-5-10l1 4c3-2 1-7 4-11Zm2 17c3-4-2-5-2-8-3 4-3 6-1 8',
 rune:'M12 3 21 19H3L12 3Zm0 5 4 7-4 4-4-4 4-7Zm0 11v3',
 crystal:'m12 3 7 7-4 11-9-4-2-7 8-7Zm0 0-2 10 5 8M4 10l6 3 9-3',
 bolt:'m14 3-9 11h6l-1 7 9-11h-6l1-7Z',
 stone:'M3 18 6 12l4 2 3-8 8 9v4H3Zm10-12 1 10-3 3m3-3 7-1',
 wind:'M3 10h12c6 0 5-7 1-5M2 14h17c5 1 3 6-1 5M5 18h7c2 0 2 3 0 3',
 vine:'M4 21C7 12 8 8 15 9c5 1 6-6 1-6M8 15C2 15 2 7 6 9c2 1 2 4 2 6Zm5-5c-1 7 6 8 7 3-1-2-5-3-7-3Z',
 moon:'M15 3a9 9 0 1 0 6 13A9 9 0 0 1 15 3Zm3 4h4m-2-2v4',
 ice:'M8 21 5 10l6-7 4 7 3-4 3 9-5 6H8Zm3-18 1 12-4 6m10-15-3 10 1 5m-4-6h9',
 snow:'M12 3v18M4 7l16 10M4 17 20 7M9 5l3 3 3-3m-6 14 3-3 3 3M6 8l1 4-4 1m18-2-4 1 1 4',
 lava:'M3 20h18l-4-6-3-1-2-7-4 9-3 1-2 4Zm9-14 1 9-3 5m6-10 3-3M6 10 4 7',
 shadow:'M2 12s4-6 10-6 10 6 10 6-4 6-10 6S2 12 2 12Zm10-5c-4 4-4 6 0 10 4-4 4-6 0-10Z',
 metal:'M3 9h18l-2 4-5 2-1 3 4 2H7l4-2-1-3-5-2-2-4Zm9-5v2m5-2-1 2M7 4l1 2',
 sun:'M12 3v3m0 12v3M3 12h3m12 0h3M6 6l2 2m8 8 2 2M6 18l2-2m8-8 2-2m-1 4a5 5 0 1 1-10 0 5 5 0 0 1 10 0Z',
 claw:'M3 15C8 13 12 9 15 4M5 18c6-2 11-7 14-13M9 21c7-2 12-7 13-12',
 horn:'M3 17c9 0 11-6 11-13 5 2 8 7 6 11-3 7-14 7-17 2Zm7-1 2 2m2-6 3 2',
 fang:'M3 7c6-4 12-4 18 0l-1 3-3-2-3 6-3-5-4 4-4-6Zm2 9c4 5 11 6 15 0l-5 1-3-3-3 3-4-1Z',
 feather:'M4 21 19 5M7 18C7 10 13 4 21 3c0 8-5 15-14 15Zm5-6V8m0 4 5-1',
 void:'M19 18C11 23 3 18 4 11 5 5 11 3 16 6c4 3 2 8-2 9-4 1-6-3-3-5m9 0 2 2-2 2',
 shield:'M12 3c3 2 6 3 8 3v6c0 4-3 7-8 9-5-2-8-5-8-9V6c2 0 5-1 8-3Zm-3 9 2 2 4-4',
 heal:'M9 3h6v6h6v6h-6v6H9v-6H3V9h6V3Z',
 switch:'M4 9h15l-4-4m5 10H5l4 4',
 eye:'M3 12a10 10 0 0 1 18 0 10 10 0 0 1-18 0Zm9-4v8m-4-4h8',
 core:'m12 3 7 4v10l-7 4-7-4V7l7-4Zm0 5 4 4-4 4-4-4 4-4Z',
 sword:'m20 3-1 6-8 8-4-4 8-8 5-2ZM5 12l7 7m-3-2-4 4-2-2 4-4',
 hammer:'m11 4 9 4-3 6-9-4 3-6Zm0 8-6 9-2-2 6-8',
};

// The small inset indicates a real secondary effect; the large emblem depicts the ability.
const marks:Record<ArtMark,string>={
 heal:'M12 4v16M4 12h16',guard:glyphPaths.shield,burn:glyphPaths.flame,bleed:ART_PATHS.droplet,
 weak:'M5 8l7 7 7-7M12 3v12',vulnerable:ART_PATHS.crack,freeze:glyphPaths.snow,pierce:ART_PATHS.spear,
 drain:'M9 3h9v4h3v14H6V7h3Z M9 13h9',power:ART_PATHS.flare,strike:glyphPaths.sword,
 energy:glyphPaths.bolt,control:glyphPaths.eye,switch:glyphPaths.switch,survive:ART_PATHS.heart,core:glyphPaths.core,
};
export function SkillIcon({beastId,action,weapon:rawWeapon,trial,className=''}:{beastId:string;action:SkillIconAction;weapon?:GearId;trial?:string;className?:string}){
 const weapon=rawWeapon&&gearBaseId(rawWeapon);
 const {motif,ink,glow,art,mark}=skillArtwork(beastId,action,weapon);
 const baseKey=action==='weapon'&&weapon?`weapon-${weapon}`:`${beastId}-${action}`;
 const trialKey=trial?`${trial}-${action}`:'';
 const trialImage=trialArtworkFiles[`../assets/trial-skills/${trialKey}.webp`];
 const artKey=trialImage?trialKey:baseKey;
 const replacedWard=usesVectorWard(beastId,action,trial);
 const trialArt=trialMoveArtwork(trial,action);
 const image=usesVectorSkill(beastId,action,trial)?undefined:trialImage??artworkFiles[`../assets/skills/${baseKey}.webp`];
 const [failed,setFailed]=useState<string|null>(null);
 const passiveArt=action==='passive'?passiveArtwork(beastId,trial):undefined;
 const central=passiveArt?.path??trialArt?.path??(art?ART_PATHS[art]:action==='attack'?ART_PATHS.slash:glyphPaths[motif]);
 const ward=action==='ward'&&!replacedWard&&(!trialArt||trialArt.kind==='shield'),passive=action==='passive',heavy=action==='heavy';
 return <span className={`skill-icon${className?` ${className}`:''}`} data-skill={action} data-motif={motif} data-art={passiveArt?.kind??trialArt?.kind??art??motif} aria-hidden="true" style={{'--skill-ink':ink,'--skill-glow':glow} as CSSProperties}>
  {image&&failed!==artKey?<img src={image} alt="" width={40} height={40} loading="lazy" onError={()=>setFailed(artKey)}/>:<svg viewBox="0 0 40 40" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" focusable="false">
   <path d="M2 14V3h11M27 3h11v11M38 26v11H27M13 37H2V26" opacity=".38" strokeWidth=".85"/>
   {heavy&&<path d="M20 2 37 20 20 38 3 20Z" fill="currentColor" fillOpacity=".10" strokeOpacity=".65" strokeWidth="1.1"/>}
   {ward&&<path d="M20 3 34 9v11q-1 11-14 17Q7 31 6 20V9Z" fill="currentColor" fillOpacity=".10" strokeWidth="1.25" opacity=".8"/>}
   {passive&&<circle cx="20" cy="20" r="16" strokeDasharray="2 3" strokeWidth="1.2" opacity=".68"/>}
   <path d={central} transform={ward?'translate(9 7) scale(.91)': 'translate(5 5) scale(1.24)'} strokeWidth="4" strokeOpacity=".19"/>
   <path d={central} transform={ward?'translate(9 7) scale(.91)': 'translate(5 5) scale(1.24)'} fill="currentColor" fillOpacity=".12" strokeWidth="1.8"/>
   {(!trialArt&&(mark||action==='attack'))&&<g transform="translate(25 25)"><rect width="14" height="14" rx="3.5" fill="#101d2d" strokeWidth=".8"/><path d={mark?marks[mark]:glyphPaths[motif]} transform="translate(1.5 1.5) scale(.46)" strokeWidth="2.7"/></g>}
  </svg>}
 </span>;
}
