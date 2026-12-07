// [radius, center above the ground], in fractions of the scaled 300×240 art width.
// Derived from alpha > 32 of each bundled 600×480 illustration, with a small gear/glow margin.
const SHIELD_FIT:Readonly<Record<string,readonly [number,number]>>={
 reedserpent:[0.4827, 0.39], ashowl:[0.4893, 0.3883], auroraowl:[0.4958, 0.3967], mistowl:[0.492, 0.3775],
 sunjackal:[0.4421, 0.3758], stormlynx:[0.515,0.33], runelynx:[0.4498, 0.3892], amberlynx:[0.4451, 0.3633],mossstag:[0.441, 0.4208], frostgolem:[0.432, 0.4133], stargolem:[0.4377, 0.4217],
 dawnstag:[0.4045, 0.3742],
 aether:[0.4751, 0.3575],
 aqua:[0.4964,0.305],
 basalt:[0.5385,0.3233],
 chimeowl:[0.4901, 0.365],
 cinder:[0.5277,0.3258],
 eclipse:[0.479, 0.3717],
 ember:[0.4815,0.3133],
 faultmole:[0.4589, 0.345],
 fern:[0.4554,0.3158],
 frost:[0.5082,0.3367],
 gale:[0.5023,0.2983],
 glacier:[0.5173,0.3067],
 glintnewt:[0.4605, 0.3225],
 harpy:[0.496, 0.4042],
 iron:[0.4048, 0.3892],
 leviathan:[0.4325, 0.3267],
 moon:[0.5069,0.33],
 moss:[0.5379,0.3175],
 obsidian:[0.4671,0.34],
 phoenix:[0.4297,0.2667],
 quartz:[0.4482, 0.3608],
 ray:[0.5714,0.34],
 scarab:[0.4721, 0.3408],
 sentinel:[0.4627,0.3258],
 spark:[0.5545,0.3233],
 stone:[0.551,0.32],
 storm:[0.5433,0.34],
 thorn:[0.4561,0.3233],
 tide:[0.5344,0.3083],
 veilram:[0.4294, 0.3767],
 wisp:[0.3806,0.3067],
 cordis:[0.412,0.3608],
 solaris:[0.444, 0.362],
 cryoguard:[0.412, 0.37],
 sideris:[0.52,0.36],
 noctyl:[0.5987,0.3608],
};
// Shared visual geometry. All dimensions in CSS pixels, in the untransformed stage.
export function battleStageGeometry(width:number,height:number,scale:number,id?:string,trial?:string){
 const artWidth=Math.max(1,Math.min(width,height*1.25));
 const artHeight=artWidth*.8;
 const ground=Math.max(0,height-4);
 const bodyWidth=artWidth*scale,bodyHeight=artHeight*scale;
 const center=ground-bodyHeight*.46;
 const fit=SHIELD_FIT[trial==='elite-grove'?'solaris':trial==='elite-ridge'?'cryoguard':trial==='star-crown'?'sideris':trial==='echo-noctyl'?'noctyl':trial==='echo-cordis'?'cordis':id??'']??[.44,.38];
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
const CONTACT_FRONT:Readonly<Record<string,number>>={reedserpent:0.3933333333333333,ashowl:0.3883333333333333,auroraowl:0.4,mistowl:0.38666666666666666,sunjackal:0.2816666666666667,stormlynx:0.27666666666666667,runelynx:0.24833333333333332,amberlynx:0.315,mossstag:0.24,frostgolem:0.26666666666666666,stargolem:0.25833333333333336,dawnstag:0.27,wisp:0.215,phoenix:0.27,moon:0.28,spark:0.32,cinder:0.31166667,aqua:0.22833333,obsidian:0.25833333,ember:0.28166667,thorn:0.19,eclipse:0.3283333333333333,tide:0.315,storm:0.29666667,glacier:0.29833333,aether:0.31333333333333335,glintnewt:0.36333333333333334,iron:0.26166666666666666,scarab:0.34,basalt:0.25833333,chimeowl:0.38666666666666666,ray:0.36666667,sentinel:0.24,stone:0.30166667,veilram:0.285,fern:0.24,moss:0.25166667,gale:0.29333333,frost:0.23166667,harpy:0.37833333333333335,faultmole:0.2866666666666667,quartz:0.31333333333333335,leviathan:0.25833333333333336,solaris:0.285,cryoguard:0.298,sideris:.44,noctyl:.332,cordis:.193};
export function contactReach(bodyWidth:number,id?:string,trial?:string){
 return bodyWidth*(CONTACT_FRONT[trial==='elite-grove'?'solaris':trial==='elite-ridge'?'cryoguard':trial==='star-crown'?'sideris':trial==='echo-noctyl'?'noctyl':trial==='echo-cordis'?'cordis':id??'']??.32);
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
