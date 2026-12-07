export const LEGACY_SAVE_KEY = 'card-game-v2.save';
export const PREVIOUS_SAVE_KEY = 'card-game-v2.balance-v1.save';
export const PRE_HUNT_SAVE_KEY = 'card-game-v2.story-v1.save';
export const PRE_LOOT_SAVE_KEY = 'card-game-v2.hunting-v1.save';
export const PRE_RESOURCE_SAVE_KEY = 'card-game-v2.loot-v1.save';
export const PRE_GEAR_SAVE_KEY = 'card-game-v2.resources-v1.save';
export const PRE_EXPLORATION_SAVE_KEY = 'card-game-v2.gear-v2.save';
export const PRE_SUMMONER_SAVE_KEY = 'card-game-v2.exploration-v1.save';
export const PRE_STABILITY_SAVE_KEY = 'card-game-v2.summoner-v1.save';
export const SAVE_KEY = 'card-game-v2.stability-v1.save';
export const SAVE_SCHEMA = 20;
export const ECONOMY_MIGRATION_BACKUP_KEY = SAVE_KEY + '.pre-economy-v1';
export const MIGRATION_BACKUP_KEY = SAVE_KEY + '.schema19-backup';
// Latest migration whose exact bytes are not retained by historical rollback slots.
export const LATEST_MIGRATION_BACKUP_KEY = SAVE_KEY + '.latest-migration-backup';
// Current slot first; legacy balance and prototype campaigns remain separate.
export const SAVE_READ_KEYS = [SAVE_KEY, PRE_STABILITY_SAVE_KEY, PRE_SUMMONER_SAVE_KEY, PRE_EXPLORATION_SAVE_KEY, PRE_GEAR_SAVE_KEY, PRE_RESOURCE_SAVE_KEY, PRE_LOOT_SAVE_KEY, PRE_HUNT_SAVE_KEY] as const;
export function readSaveSlot(storage: Pick<Storage, 'getItem'>): string | null {
    for (const key of SAVE_READ_KEYS) {
        const raw = storage.getItem(key);
        if (raw != null)
            return raw;
    }
    return null;
}
