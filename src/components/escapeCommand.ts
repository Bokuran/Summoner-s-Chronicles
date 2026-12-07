type EscapeState={native:boolean;editor:boolean;battle:boolean;overlay:string|null;menu:boolean};
export function escapeCommand({native,editor,battle,overlay,menu}:EscapeState){
 if(native||editor||overlay==='bestiary')return null;
 if(overlay==='intro')return 'intro';
 if(overlay)return 'close-overlay';
 if(battle)return null;
 return menu?'close-menu':'open-menu';
}
