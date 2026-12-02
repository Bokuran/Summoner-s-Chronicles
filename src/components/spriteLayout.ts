import type { BeastId } from '../game/battle.ts';
import type { ArtPoint } from '../game/gearVisual.ts';

// The WebP images share the original 300 × 240 coordinate space.
// These anchors are measured from the new silhouettes, not the legacy SVGs.
type SpriteAnchors = Readonly<Record<'head'|'body'|'front'|'back'|'accessory'|'weapon',ArtPoint>>;
const PILOT_ANCHORS:Readonly<Partial<Record<BeastId,SpriteAnchors>>> = Object.freeze({
 veilram:{head:[76,79],body:[154,140],front:[109,206],back:[196,206],accessory:[107,117],weapon:[205,140]},
 glintnewt:{head:[68,142],body:[144,158],front:[94,196],back:[204,201],accessory:[102,146],weapon:[198,158]},
 chimeowl:{head:[93,100],body:[150,150],front:[119,207],back:[176,207],accessory:[114,122],weapon:[200,150]},
 faultmole:{head:[67,129],body:[145,147],front:[93,204],back:[194,202],accessory:[101,141],weapon:[199,147]},
 aqua:{head:[78,47],body:[124,125],front:[88,201],back:[190,201],accessory:[65,99],weapon:[179,125]},
 moss:{head:[79,47],body:[126,125],front:[94,200],back:[188,200],accessory:[66,99],weapon:[181,125]},
 ember:{head:[78,48],body:[130,120],front:[96,199],back:[200,199],accessory:[70,92],weapon:[185,120]},
 spark:{head:[49,78],body:[117,167],front:[39,203],back:[154,203],accessory:[43,131],weapon:[172,167]},
 stone:{head:[64,47],body:[131,123],front:[76,203],back:[204,203],accessory:[52,96],weapon:[186,123]},
 gale:{head:[74,49],body:[122,126],front:[62,203],back:[164,203],accessory:[60,103],weapon:[177,126]},
 wisp:{head:[143,55],body:[145,91],front:[103,125],back:[183,126],accessory:[114,101],weapon:[200,91]},
 sentinel:{head:[132,54],body:[148,105],front:[75,155],back:[215,155],accessory:[112,105],weapon:[203,105]},
 fern:{head:[85,65],body:[135,132],front:[104,199],back:[190,199],accessory:[79,109],weapon:[190,132]},
 moon:{head:[91,40],body:[130,144],front:[88,199],back:[186,199],accessory:[76,103],weapon:[185,144]},
 obsidian:{head:[135,42],body:[144,98],front:[76,143],back:[207,143],accessory:[111,91],weapon:[199,98]},
 storm:{head:[76,58],body:[145,138],front:[119,193],back:[227,194],accessory:[76,117],weapon:[200,138]},
 frost:{head:[88,48],body:[128,129],front:[103,202],back:[199,202],accessory:[88,105],weapon:[183,129]},
 glacier:{head:[81,40],body:[125,128],front:[103,202],back:[188,202],accessory:[76,103],weapon:[180,128]},
 cinder:{head:[64,107],body:[142,145],front:[126,200],back:[233,200],accessory:[76,144],weapon:[197,145]},
 basalt:{head:[76,47],body:[120,126],front:[103,194],back:[192,194],accessory:[68,103],weapon:[175,126]},
 thorn:{head:[85,54],body:[125,136],front:[99,201],back:[178,201],accessory:[70,105],weapon:[180,136]},
 ray:{head:[105,91],body:[140,120],front:[77,123],back:[211,104],accessory:[114,135],weapon:[195,120]},
 tide:{head:[45,77],body:[145,111],front:[54,160],back:[241,146],accessory:[73,112],weapon:[200,111]},
 phoenix:{head:[94,60],body:[137,104],front:[103,140],back:[121,146],accessory:[101,93],weapon:[192,104]},
 quartz:{head:[70,103],body:[150,117],front:[80,201],back:[237,201],accessory:[104,142],weapon:[205,117]},
 harpy:{head:[112,44],body:[120,90],front:[85,115],back:[166,112],accessory:[112,73],weapon:[175,90]},
 scarab:{head:[64,103],body:[151,100],front:[75,182],back:[234,183],accessory:[77,136],weapon:[206,100]},
 leviathan:{head:[92,44],body:[143,122],front:[91,133],back:[211,150],accessory:[113,83],weapon:[198,122]},
 eclipse:{head:[88,45],body:[125,128],front:[85,200],back:[183,200],accessory:[72,99],weapon:[180,128]},
 iron:{head:[131,47],body:[145,103],front:[80,144],back:[211,144],accessory:[112,91],weapon:[200,103]},
 aether:{head:[80,52],body:[125,135],front:[90,199],back:[190,199],accessory:[75,111],weapon:[180,135]},
});
export function spriteAnchors(id:BeastId):SpriteAnchors|undefined {return PILOT_ANCHORS[id];}
