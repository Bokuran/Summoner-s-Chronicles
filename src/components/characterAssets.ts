/// <reference types="vite/client" />
import type { CharacterId } from './characterVisual.ts';
import summoner from '../assets/characters/summoner.webp';
import eira from '../assets/characters/eira.webp';
import arden from '../assets/characters/arden.webp';
import lyra from '../assets/characters/lyra.webp';
import teren from '../assets/characters/teren.webp';
import mira from '../assets/characters/mira.webp';
import ren from '../assets/characters/ren.webp';
import selena from '../assets/characters/selena.webp';
import nora from '../assets/characters/nora.webp';
export const CHARACTER_ART:Readonly<Record<CharacterId,string>>={summoner,eira,arden,lyra,teren,mira,ren,selena,nora};
