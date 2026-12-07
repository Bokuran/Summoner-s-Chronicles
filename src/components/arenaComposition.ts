import type {ArenaScene} from './battleArenaRegistry.ts';

// The approved painted images use the same approximately 16:9 camera.
// Floor coordinates refer to the un-cropped master image, not to the HUD.
// Ally A is the foreground position; Ally B is the rear position.
export const ARENA_FLOORS:Readonly<Record<ArenaScene,readonly [number,number,number]>>={
 clearing:[.70,.63,.67],forest:[.71,.64,.68],
 valley:[.70,.63,.67],grove:[.70,.63,.67],ridge:[.73,.66,.70],
 tower:[.71,.64,.68],echo:[.72,.65,.69],star:[.72,.65,.69],
};
export type ArenaRect={width:number;height:number;top:number};
export type FormationSlot={left:number;width:number;height:number;floor:number};
const clamp=(n:number,lo:number,hi:number)=>Math.max(lo,Math.min(hi,n));
// Tall, scrollable mobile screens must not size the image to the entire action dock.
// Render the scene from the top of the HUD through the central battle ground instead.
export function paintedFrame(screen:ArenaRect,arena:ArenaRect){
 const compact=screen.width<=700;
 const height=compact?Math.max(screen.width*941/1672,(arena.top-screen.top+Math.max(1,arena.height-48))/.70):Math.max(screen.height,screen.width*941/1672);
 return {height,top:compact?screen.top:screen.top+screen.height-height};
}
// Match the CSS center-bottom cover. Keep the floor on the visible central ground,
// with space for the fixed 44px status row and the 4px art-stage ground margin.
export function battleFormation(scene:ArenaScene,screen:ArenaRect,arena:ArenaRect,duo:boolean):FormationSlot[]{
 const width=Math.max(1,arena.width),height=Math.max(1,arena.height);
 const frame=paintedFrame(screen,arena);
 const upper=Math.max(1,height-48),lower=Math.min(upper,height*.57);
 const project=(fraction:number)=>clamp(frame.top+frame.height*fraction-arena.top,lower,upper);
 const [a,b,e]=ARENA_FLOORS[scene];
 const front=project(a),rear=Math.max(lower,Math.min(project(b),front-Math.min(32,height*.075))),enemy=project(e);
 const compact=width<700;
 const slot=(center:number,fraction:number,floor:number):FormationSlot=>{
  const w=Math.min(width*fraction,520);
  return {left:center*width-w/2,width:w,height:Math.min(height,floor+48),floor};
 };
 return duo?[slot(compact?.16:.18,compact?.29:.23,front),slot(compact?.45:.40,compact?.27:.21,rear),slot(compact?.80:.78,compact?.34:.32,enemy)]:[slot(.25,.43,front),slot(.75,.43,enemy)];
}
