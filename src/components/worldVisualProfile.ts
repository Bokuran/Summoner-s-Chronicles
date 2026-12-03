// Presentation budget: deterministic quality presets, no gameplay dependencies.
export const WORLD_VISUAL_BUDGET = {
  low: { plants: 360, crownDetail: 1, grassBlades: 5, shadowSize: 1024, wind: false },
  standard: { plants: 1850, crownDetail: 2, grassBlades: 9, shadowSize: 2048, wind: true },
} as const;
const clamp = (n: number) => Math.min(1, Math.max(0, n));
export function atmosphereVisual(_hour: number, cloud: number, rain: number, _fog: number) {
  return {
    wetness: clamp(rain),
    wind: .45 + .45 * clamp(cloud) + .6 * clamp(rain),
  };
}
