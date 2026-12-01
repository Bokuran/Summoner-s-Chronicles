export const HERO_DIRECTIONS = ['front', 'side', 'back'] as const;
export const HERO_CLIP_LENGTHS = { idle: 4, walk: 12, run: 12 } as const;
export type HeroDirection = typeof HERO_DIRECTIONS[number];
export type HeroMode = keyof typeof HERO_CLIP_LENGTHS;
export type HeroClipId = `${HeroDirection}-${HeroMode}`;
export type HeroFrameId = `${HeroClipId}-${number}`;
export type HeroMotionState = { direction: HeroDirection; flip: boolean; mode: HeroMode; phase: number };

// Keep the visible height of the original 649 px illustration with the new 600 px silhouettes.
export const HERO_ART_SCALE = 649 / 600;
const STRIDE_DISTANCE = { walk: 3, run: 3.4 };
const IDLE_CYCLE_SECONDS = 1.6;

export function initialHeroMotion(): HeroMotionState {
  return { direction: 'front', flip: false, mode: 'idle', phase: 0 };
}

// Sample actual displacement after collision resolution.
export function stepHeroMotion(
  previous: HeroMotionState, dx: number, dz: number, dt: number,
  running: boolean, paused: boolean, reduced: boolean,
): HeroMotionState {
  const distance = Math.hypot(dx, dz);
  const moving = !paused && distance > .0001;
  let { direction, flip } = previous;
  if (moving) {
    const x = Math.abs(dx), z = Math.abs(dz);
    // Keep the last axis close to diagonals so small changes do not switch the view.
    const side = x > z * 1.12 || (x >= z / 1.12 && direction === 'side');
    direction = side ? 'side' : dz < 0 ? 'back' : 'front';
    flip = side && dx > 0;
  }
  if (paused || reduced) return { direction, flip, mode: 'idle', phase: 0 };
  if (!moving) {
    const phase = previous.mode === 'idle' ? previous.phase + dt / IDLE_CYCLE_SECONDS : 0;
    return { direction, flip, mode: 'idle', phase: phase % 1 };
  }
  const mode = running ? 'run' : 'walk';
  const phase = (previous.mode === 'idle' ? .25 : previous.phase) + distance / STRIDE_DISTANCE[mode];
  return { direction, flip, mode, phase: phase % 1 };
}

export function heroFrameIndex({ mode, phase }: HeroMotionState): number {
  return Math.floor(phase * HERO_CLIP_LENGTHS[mode]);
}

export function heroAnchorX(direction: HeroDirection, flip: boolean): number {
  if (direction !== 'side') return .5;
  return flip ? 1 - 198 / 512 : 198 / 512;
}
