// Visual session clock only; no gameplay, save schema, respawn or battle timer dependency.
export const DAY_LENGTH_MS=12*60*1000;
export const normalizeHour=(hour:number)=>((Number.isFinite(hour)?hour:12)%24+24)%24;
export function hourAt(elapsedMs:number,offsetHours=12){return normalizeHour(offsetHours+(Number.isFinite(elapsedMs)?elapsedMs:0)*24/DAY_LENGTH_MS);}
export function nextDayPhase(hour:number){const h=normalizeHour(hour);return [6,12,18,24].find(n=>n>h+.001)??30;}
export function clockLabel(hour:number){const h=normalizeHour(hour),minutes=Math.floor(h*60);const phase=h>=5&&h<8?'Рассвет':h>=8&&h<17?'День':h>=17&&h<20?'Закат':'Ночь';return `${String(Math.floor(minutes/60)).padStart(2,'0')}:${String(minutes%60).padStart(2,'0')} · ${phase}`;}
// Fixed source-local illumination in both quality modes. Never gate light by hero distance.
export function localLightProfile(quality:'standard'|'low',strength:number,lampIntensity:number){return {range:quality==='low'?12:15,intensity:Math.max(0,lampIntensity)*Math.max(0,strength)*1.55,decay:2};}
export type Daylight={sky:number;hemi:number;ground:number;sunColor:number;hemiIntensity:number;sunIntensity:number;lampIntensity:number;windowEmission:number;spriteTint:number;sunX:number;sunY:number;sunZ:number};
// A smooth closed curve. Daytime keeps each zone's existing palette; twilight and
// moonlight share the same world clock. Sprite tint is independent of nameplates.
const frames=[
 {h:0,sky:0x182b48,hemi:0x91b3ec,ground:0x263e50,sunColor:0x9ebef8,hemiIntensity:.72,sunIntensity:.32,lampIntensity:13,windowEmission:1.55,spriteTint:.70},
 {h:4.5,sky:0x38445c,hemi:0xadc3ed,ground:0x384e4c,sunColor:0xb8c3f4,hemiIntensity:.85,sunIntensity:.42,lampIntensity:12,windowEmission:1.45,spriteTint:.76},
 {h:6,sky:0xd9a68d,hemi:0xffe3ce,ground:0x6a6850,sunColor:0xffb77d,hemiIntensity:1.45,sunIntensity:1.65,lampIntensity:7,windowEmission:1.0,spriteTint:.93},
 {h:8,sky:0xffffff,hemi:0xe5f6ff,ground:0x41604a,sunColor:0xffe5b6,hemiIntensity:2,sunIntensity:2.55,lampIntensity:1.0,windowEmission:.32,spriteTint:1},
 {h:16,sky:0xffffff,hemi:0xe5f6ff,ground:0x41604a,sunColor:0xffe5b6,hemiIntensity:2,sunIntensity:2.55,lampIntensity:1.0,windowEmission:.32,spriteTint:1},
 {h:18,sky:0xc78676,hemi:0xf8c5a5,ground:0x615748,sunColor:0xffa164,hemiIntensity:1.38,sunIntensity:1.7,lampIntensity:8,windowEmission:1.12,spriteTint:.92},
 {h:20,sky:0x32405c,hemi:0x9db7e9,ground:0x304558,sunColor:0xa9c3ff,hemiIntensity:.85,sunIntensity:.45,lampIntensity:12.5,windowEmission:1.45,spriteTint:.75},
 {h:24,sky:0x182b48,hemi:0x91b3ec,ground:0x263e50,sunColor:0x9ebef8,hemiIntensity:.72,sunIntensity:.32,lampIntensity:13,windowEmission:1.55,spriteTint:.70},
] as const;
const mix=(a:number,b:number,t:number)=>a+(b-a)*t;
function blend(a:number,b:number,t:number){let c=0;for(const shift of [16,8,0])c|=Math.round(mix((a>>shift)&255,(b>>shift)&255,t))<<shift;return c;}
export function daylightAt(hour:number,daySky:number):Daylight{
 const h=normalizeHour(hour);const i=frames.findIndex(f=>f.h>h);const a=frames[i-1],b=frames[i];const raw=(h-a.h)/(b.h-a.h),t=raw*raw*(3-2*raw);
 const color=(k:'sky'|'hemi'|'ground'|'sunColor')=>blend(k==='sky'&&a.sky===0xffffff?daySky:a[k],k==='sky'&&b.sky===0xffffff?daySky:b[k],t);
 const value=(k:'hemiIntensity'|'sunIntensity'|'lampIntensity'|'windowEmission'|'spriteTint')=>mix(a[k],b[k],t);
 const angle=(h-12)*Math.PI/12;
 return {sky:color('sky'),hemi:color('hemi'),ground:color('ground'),sunColor:color('sunColor'),hemiIntensity:value('hemiIntensity'),sunIntensity:value('sunIntensity'),lampIntensity:value('lampIntensity'),windowEmission:value('windowEmission'),spriteTint:value('spriteTint'),sunX:-15*Math.cos(angle)+18*Math.sin(angle),sunY:12+13*Math.max(0,Math.cos(angle)),sunZ:11*Math.cos(angle)+5*Math.sin(angle)};
}
