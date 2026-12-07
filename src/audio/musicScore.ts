import { isCity, isTower, type Zone } from '../game/world.ts';
export type MusicTheme = 'city' | 'openworld' | 'tower' | 'battle';
export type MusicScene = {
    zone: Zone;
    enemyId?: string;
    finished?: boolean;
};
// One track per supplied scene category; battle overrides every world zone.
export function themeFor(scene: MusicScene): MusicTheme {
    if (scene.enemyId)
        return 'battle';
    return isCity(scene.zone) ? 'city' : isTower(scene.zone) ? 'tower' : 'openworld';
}
