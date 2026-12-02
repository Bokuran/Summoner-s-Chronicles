// [radius, center above the ground], in fractions of the scaled 300×240 art width.
// Derived from alpha > 32 of each bundled 600×480 illustration, with a small gear/glow margin.
const SHIELD_FIT:Readonly<Record<string,readonly [number,number]>>={
 aether:[0.5358,0.3608],
 aqua:[0.5172,0.3642],
 basalt:[0.5304,0.3608],
 chimeowl:[0.413,0.3542],
 cinder:[0.5722,0.3608],
 eclipse:[0.4851,0.3608],
 ember:[0.5269,0.3642],
 faultmole:[0.5273,0.2767],
 fern:[0.4977,0.3608],
 frost:[0.5081,0.3608],
 gale:[0.5503,0.3533],
 glacier:[0.517,0.3608],
 glintnewt:[0.5255,0.2459],
 harpy:[0.4388,0.3608],
 iron:[0.4609,0.3608],
 leviathan:[0.4789,0.3608],
 moon:[0.4682,0.36],
 moss:[0.5044,0.3642],
 obsidian:[0.4458,0.3608],
 phoenix:[0.4372,0.3608],
 quartz:[0.5723,0.3608],
 ray:[0.5298,0.3608],
 scarab:[0.6078,0.355],
 sentinel:[0.4507,0.3617],
 spark:[0.5425,0.2758],
 stone:[0.5954,0.34],
 storm:[0.5977,0.335],
 thorn:[0.4955,0.3608],
 tide:[0.6122,0.3567],
 veilram:[0.4643,0.3542],
 wisp:[0.3998,0.3608],
 cordis:[0.412,0.3608],
 noctyl:[0.5987,0.3608],
};
// Shared visual geometry. All dimensions in CSS pixels, in the untransformed stage.
export function battleStageGeometry(width:number,height:number,scale:number,id?:string,trial?:string){
 const artWidth=Math.max(1,Math.min(width,height*1.25));
 const artHeight=artWidth*.8;
 const ground=Math.max(0,height-4);
 const bodyWidth=artWidth*scale,bodyHeight=artHeight*scale;
 const center=ground-bodyHeight*.46;
 const fit=SHIELD_FIT[trial==='echo-noctyl'?'noctyl':trial==='echo-cordis'?'cordis':id??'']??[.44,.38];
 const diameter=bodyWidth*fit[0]*2;
 const shieldCenter=ground-bodyWidth*fit[1];
 return {artWidth,artHeight,ground,bodyWidth,bodyHeight,center,diameter,shieldCenter,hpTop:ground-bodyHeight*.925,reach:bodyWidth*.34,r:Math.max(21,Math.min(156,bodyWidth*.46))};
}
// Canvas spill space independent from gameplay dimensions. Physical screen is the final clip.
export function vfxOverscan(width:number,height:number){
 return {x:Math.min(260,Math.max(96,Math.ceil(width*.18))),y:Math.min(240,Math.max(100,Math.ceil(height*.55)))};
}

// Visible front edge (2.5th alpha percentile, excluding the ground shadow).
// The art faces left in its source; allied art is mirrored. Distances are CSS pixels.
const CONTACT_FRONT:Readonly<Record<string,number>>={wisp:.24,phoenix:.242,moon:.272,spark:.393,cinder:.363,aqua:.315,obsidian:.273,ember:.315,thorn:.282,eclipse:.27,tide:.427,storm:.355,glacier:.288,aether:.308,glintnewt:.402,iron:.26,scarab:.407,basalt:.297,chimeowl:.25,ray:.362,sentinel:.283,stone:.405,veilram:.298,fern:.288,moss:.313,gale:.348,frost:.28,harpy:.268,faultmole:.345,quartz:.383,leviathan:.288,noctyl:.332,cordis:.193};
export function contactReach(bodyWidth:number,id?:string,trial?:string){
 return bodyWidth*(CONTACT_FRONT[trial==='echo-noctyl'?'noctyl':trial==='echo-cordis'?'cordis':id??'']??.32);
}
export type GroundAnchor={x:number;floor:number;reach:number};
export function meleeRoute(actor:GroundAnchor,target:GroundAnchor,partner:GroundAnchor|undefined,arenaHeight:number){
 const dx=target.x-actor.x,dy=target.floor-actor.floor;
 // A small overlap of the outer silhouettes reads as a hit rather than a gap.
 const x=Math.sign(dx)*Math.max(0,Math.abs(dx)-actor.reach-target.reach*.92);
 const crosses=!!partner&&Math.sign(dx)*(partner.x-actor.x)>0&&Math.sign(dx)*(target.x-partner.x)>0&&Math.abs(x)>Math.abs(partner.x-actor.x)*.75;
 const bypass=crosses?-Math.min(86,Math.max(18,arenaHeight*.20)):0;
 return {x,y:dy,bypass};
}
