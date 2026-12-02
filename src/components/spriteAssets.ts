/// <reference types="vite/client" />
import type { BeastId } from '../game/battle.ts';
// Inline assets are deliberate: SVGs rasterized as images for Three.js cannot
// load external subresources, even from the same origin. Vite ?inline embeds them.
import aqua from '../assets/sprites/aqua.webp?inline';
import moss from '../assets/sprites/moss.webp?inline';
import ember from '../assets/sprites/ember.webp?inline';
import spark from '../assets/sprites/spark.webp?inline';
import stone from '../assets/sprites/stone.webp?inline';
import gale from '../assets/sprites/gale.webp?inline';
import wisp from '../assets/sprites/wisp.webp?inline';
import sentinel from '../assets/sprites/sentinel.webp?inline';
import fern from '../assets/sprites/fern.webp?inline';
import moon from '../assets/sprites/moon.webp?inline';
import obsidian from '../assets/sprites/obsidian.webp?inline';
import storm from '../assets/sprites/storm.webp?inline';
import frost from '../assets/sprites/frost.webp?inline';
import glacier from '../assets/sprites/glacier.webp?inline';
import cinder from '../assets/sprites/cinder.webp?inline';
import basalt from '../assets/sprites/basalt.webp?inline';
import thorn from '../assets/sprites/thorn.webp?inline';
import ray from '../assets/sprites/ray.webp?inline';
import tide from '../assets/sprites/tide.webp?inline';
import phoenix from '../assets/sprites/phoenix.webp?inline';
import quartz from '../assets/sprites/quartz.webp?inline';
import harpy from '../assets/sprites/harpy.webp?inline';
import scarab from '../assets/sprites/scarab.webp?inline';
import leviathan from '../assets/sprites/leviathan.webp?inline';
import eclipse from '../assets/sprites/eclipse.webp?inline';
import iron from '../assets/sprites/iron.webp?inline';
import aether from '../assets/sprites/aether.webp?inline';
import veilram from '../assets/sprites/veilram.webp?inline';
import glintnewt from '../assets/sprites/glintnewt.webp?inline';
import chimeowl from '../assets/sprites/chimeowl.webp?inline';
import faultmole from '../assets/sprites/faultmole.webp?inline';
const SPRITES:Readonly<Partial<Record<BeastId,string>>> = Object.freeze({veilram,glintnewt,chimeowl,faultmole,aqua,moss,ember,spark,stone,gale,wisp,sentinel,fern,moon,obsidian,storm,frost,glacier,cinder,basalt,thorn,ray,tide,phoenix,quartz,harpy,scarab,leviathan,eclipse,iron,aether});
export function beastSprite(id:BeastId):string|undefined {return SPRITES[id];}
