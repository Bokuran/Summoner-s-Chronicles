import {useRef,useState} from 'react';
import {emptyHistory,recordHistory,stepHistory,HISTORY_LIMIT} from '../game/editorHistory.ts';
export function useEditorHistory<T>(limit=HISTORY_LIMIT){
 const ref=useRef(emptyHistory<T>()),[history,setHistory]=useState(ref.current);
 function remember(before:T){ref.current=recordHistory(ref.current,before,limit);setHistory(ref.current);}
 function step(current:T,direction:'undo'|'redo'){const next=stepHistory(ref.current,current,direction,limit);if(!next)return null;ref.current=next.history;setHistory(ref.current);return next.value;}
 return {undo:history.past,redo:history.future,remember,step};
}
