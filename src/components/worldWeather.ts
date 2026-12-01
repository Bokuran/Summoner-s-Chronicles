// Presentation-only weather. No dependence on player position or game/save state.
export const WEATHER_KINDS=['clear','cloudy','rain','fog'] as const;
export type WeatherKind=typeof WEATHER_KINDS[number];
export const WEATHER_PHASE_MS=90_000;
export const WEATHER_BLEND_MS=10_000;
export const WEATHER_LABELS:Record<WeatherKind,string>={clear:'Ясно',cloudy:'Облачно',rain:'Дождь',fog:'Туман'};
const profiles={
 clear:{cloud:0,rain:0,fog:0},cloudy:{cloud:.65,rain:0,fog:.12},
 rain:{cloud:1,rain:1,fog:.28},fog:{cloud:.35,rain:0,fog:1},
} as const;
const clamp=(v:number)=>Math.max(0,Math.min(1,v));
const wrap=(v:number,n:number)=>((v%n)+n)%n;
export function weatherAt(elapsedMs:number,offsetMs=0){
 const time=wrap((Number.isFinite(elapsedMs)?elapsedMs:0)+(Number.isFinite(offsetMs)?offsetMs:0),WEATHER_PHASE_MS*WEATHER_KINDS.length);
 const index=Math.floor(time/WEATHER_PHASE_MS),phase=time%WEATHER_PHASE_MS;
 const kind=WEATHER_KINDS[index],next=WEATHER_KINDS[(index+1)%WEATHER_KINDS.length];
 const u=clamp((phase-WEATHER_PHASE_MS+WEATHER_BLEND_MS)/WEATHER_BLEND_MS),t=u*u*(3-2*u);
 const mix=(k:'cloud'|'rain'|'fog')=>profiles[kind][k]+(profiles[next][k]-profiles[kind][k])*t;
 return {kind:t>=.5?next:kind,cloud:mix('cloud'),rain:mix('rain'),fog:mix('fog')};
}
export function nextWeatherOffset(elapsedMs:number,offsetMs:number){
 const time=(Number.isFinite(elapsedMs)?elapsedMs:0)+(Number.isFinite(offsetMs)?offsetMs:0);
 const phase=wrap(time,WEATHER_PHASE_MS);
 // Once the next label is already dominant, advance beyond it.
 const advance=phase>=WEATHER_PHASE_MS-WEATHER_BLEND_MS/2?2:1;
 return (Number.isFinite(offsetMs)?offsetMs:0)+advance*WEATHER_PHASE_MS-phase;
}
export function weatherLighting(weather:ReturnType<typeof weatherAt>,near:number,far:number){
 const haze=clamp(weather.fog),cloud=clamp(weather.cloud),rain=clamp(weather.rain);
 return {sunScale:1-.49*cloud-.10*haze,hemiScale:1-.22*cloud-.07*haze,skyBlend:.27*cloud+.22*haze,fogNear:near*(1-.65*haze),fogFar:far*(1-.51*haze),spriteScale:1-.08*cloud-.04*haze,waterRoughness:.42+.30*rain};
}
export function rainCount(quality:'standard'|'low',intensity:number){return Math.round((quality==='low'?65:160)*clamp(intensity));}
// Stateless normalized particles: resize or remount does not reset the weather clock.
export function rainDrop(i:number,timeMs:number,reduced=false){
 const t=reduced?0:(Number.isFinite(timeMs)?timeMs:0)/1000;
 return {x:wrap(i*.61803398875-t*.11,1),y:wrap(i*.75487766624+t*(.65+(i%7)*.035),1),length:14+i%13};
}
export function waterOffset(now:number,reduced=false){const t=reduced?0:(Number.isFinite(now)?now:0)/1000;return {x:wrap(t*.008,1),y:wrap(t*.004,1)};}
