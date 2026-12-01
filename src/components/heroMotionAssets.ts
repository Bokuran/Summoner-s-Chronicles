import type { HeroFrameId } from './heroMotionModel.ts';

const frameUrls = import.meta.glob<string>('../assets/hero-motion/{front,side,back}-{idle,walk,run}-*.webp', {
  eager: true,
  import: 'default',
  query: '?url',
});

export function heroFrameUrl(id: HeroFrameId): string {
  return frameUrls[`../assets/hero-motion/${id}.webp`];
}
