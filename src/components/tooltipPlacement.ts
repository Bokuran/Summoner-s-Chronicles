/** Viewport positioning for portal tooltips; independent of arena and modal layout. */
export function tooltipPlacement(anchor:{left:number;top:number;bottom:number;width:number},popup:{width:number;height:number},viewport:{width:number;height:number},gap=8){
 const left=Math.max(gap,Math.min(viewport.width-popup.width-gap,anchor.left+(anchor.width-popup.width)/2));
 const above=anchor.top-popup.height-gap;
 const top=Math.max(gap,Math.min(viewport.height-popup.height-gap,above>=gap?above:anchor.bottom+gap));
 return {left,top};
}
