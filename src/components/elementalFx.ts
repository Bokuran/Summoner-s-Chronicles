import type {VisualPhase} from '../game/battle.ts';
import type {FxMotif} from './beastBattleFx.ts';

// A small deterministic vector vocabulary. Purely cosmetic, no timers or RNG.
export const ELEMENT_FX={
 water:'splash',nature:'leaves',fire:'embers',lightning:'sparks',earth:'shards',air:'gust',
} as const;
export type FxTexture=typeof ELEMENT_FX[keyof typeof ELEMENT_FX]|'frost'|'crystal'|'astral';
const MOTIFS:Partial<Record<FxMotif,FxTexture>>={wave:'splash',leaf:'leaves',vine:'leaves',flame:'embers',lava:'embers',sun:'embers',bolt:'sparks',stone:'shards',metal:'shards',wind:'gust',feather:'gust',ice:'frost',snow:'frost',crystal:'crystal',moon:'astral',shadow:'astral',void:'astral',rune:'astral'};
export function fxTexture(element:VisualPhase['element'],motif?:FxMotif):FxTexture{
 return (motif&&MOTIFS[motif])||ELEMENT_FX[element];
}
export function impactPresentation(p:VisualPhase,side:VisualPhase['side'],impacted:boolean){
 const actor=p.side===side,delta=side==='ally'?p.allyDelta:p.enemyDelta,shield=side==='ally'?p.allyShieldDelta:p.enemyShieldDelta;
 const active=impacted&&p.action!=='switch';
 const status=actor&&active&&delta<0?(p.turnEffects?.includes('burn')?'burn':p.turnEffects?.includes('bleed')?'bleed':'self'):undefined;
 return {attack:active&&!actor&&p.attack&&delta<0,shieldHit:active&&shield<0,broken:active&&shield<0&&(side==='ally'?p.allyCombat.shield:p.enemyCombat.shield)===0,heal:active&&delta>0,status,otherHit:active&&!actor&&!p.attack&&delta<0} as const;
}
// All particle coordinates use a 120×120 local space. Hard limit of eight per burst.
export const FX_PARTICLES=[[-34,-26,-35],[-12,-40,15],[24,-34,35],[39,-9,80],[30,25,120],[-29,24,-120],[-42,2,-80],[6,38,160]] as const;
export const FX_PATHS:Readonly<Record<FxTexture,string>>={
 splash:'M0 -8 Q7 0 4 5 Q0 9 -4 5 Q-7 0 0 -8Z',
 leaves:'M-7 5 Q-9 -6 8 -8 Q8 6 -7 5Z M-6 4 L5 -5',
 embers:'M0 -8 Q7 -3 4 0 Q8 5 0 8 Q-8 5 -4 0Z',
 sparks:'M2 -9 L-5 1 H0 L-2 9 L6 -2 H1Z',
 shards:'M-7 -3 L2 -8 8 -1 4 7 -5 5Z M2 -8 L0 2 4 7',
 gust:'M-9 -3 Q-1 -8 8 -3 M-7 2 Q1 -2 9 2 M-3 6 Q2 3 6 6',
 frost:'M0 -8 V8 M-7 -4 L7 4 M-7 4 L7 -4 M-3 -6 L0 -3 3 -6',
 crystal:'M0 -9 L5 -3 3 7 -3 7 -5 -3Z M0 -9 V7',
 astral:'M0 -8 Q1 -1 8 0 Q1 1 0 8 Q-1 1 -8 0 Q-1 -1 0 -8Z',
};
