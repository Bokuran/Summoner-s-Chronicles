import {skillTextParts} from './skillReadability';
export function GameDescription({text}:{text:string}){
 return <>{skillTextParts(text).map((part,i)=>part.kind==='normal'?part.text:<strong key={i} className={`skill-ink-${part.kind}`}>{part.text}</strong>)}</>;
}
