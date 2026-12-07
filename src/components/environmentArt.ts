import {isStarTower} from '../game/starTower.ts';
import { isTower, type Zone } from '../game/world.ts';
import { isEchoTower } from '../game/echoTower.ts';
import type { TowerTrialId } from '../game/towerTrials.ts';

// Presentation only: never use these keys for encounters, collision, saves or loot.
export type ArenaArt = 'clearing' | 'forest' | 'valley' | 'tower' | 'echo' | 'echo-mini' | 'echo-final';
export function arenaArtFor(zone: Zone, trial?: TowerTrialId): ArenaArt {
  // Preserve the special boss precedence, including restored battles.
  if (trial === 'echo-noctyl') return 'echo-final';
  if (trial === 'echo-cordis') return 'echo-mini';
  if (trial==='star-crown') return 'echo-final';
  if (isEchoTower(zone)||isStarTower(zone)) return 'echo';
  if (isTower(zone)) return 'tower';
  if (zone === 'valley' || zone === 'ridge') return 'valley';
  if (zone === 'clearing') return 'clearing';
  return 'forest';
}

// Warm stone and antique gold in the first tower; cool slate and lilac in Echo.
export const TOWER_ATMOSPHERE = {
  ancient: { sky: 0x18272e, fogNear: 26, fogFar: 65, hemi: 0xd7e9e4, sunColor: 0xffe6bc, hemiIntensity: 2.45, sunIntensity: 1.65 },
  echo: { sky: 0x192138, fogNear: 26, fogFar: 65, hemi: 0xcbd6ff, sunColor: 0xdad7ff, hemiIntensity: 2.45, sunIntensity: 1.65 },
} as const;
export function towerAtmosphere(echo: boolean) { return TOWER_ATMOSPHERE[echo ? 'echo' : 'ancient']; }
