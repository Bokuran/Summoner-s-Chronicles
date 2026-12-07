import { SAVE_KEY, SAVE_SCHEMA, MIGRATION_BACKUP_KEY, LATEST_MIGRATION_BACKUP_KEY, ECONOMY_MIGRATION_BACKUP_KEY } from './saveKeys.ts';
import { RARE_FOREST_RESOURCES } from './inventory.ts';
import { LEGACY_QUEST_IDS } from './quests.ts';
import type { Snapshot, StoragePort } from './save.ts';
const combatRules = [21, 22, 23, 24, 25, 26, 27, 28, 210];
const schemaBackupVersions = [8, 9, 10, 11, 12, 13, 15, 16, 17, 18, 19, 20];
function prototypeBackups(prior: Snapshot, schema: number): string[] {
    const { bag, progress, zone, battle } = prior;
    const versions = [34];
    if (schema === 13)
        versions.push(35);
    if (!bag.gathered.some(id => RARE_FOREST_RESOURCES.some(r => r.id === id)))
        versions.push(33);
    if (!bag.crafted.some(id => ['runeblade', 'runeguard', 'starcore', 'oathring'].includes(id)) &&
        !['silver', 'rune'].some(id => Object.hasOwn(bag.economy?.bought ?? {}, id) || Object.hasOwn(bag.economy?.sold ?? {}, id) || Object.hasOwn(bag.items, id)))
        versions.push(32);
    if ((bag.quests?.accepted ?? []).every(id => (LEGACY_QUEST_IDS as readonly string[]).includes(id)))
        versions.push(31);
    if (bag.storyStep === undefined)
        versions.push(30);
    if (!progress.cards.includes('aether') && zone !== 'tower10' && battle?.enemy.id !== 'aether')
        versions.push(29);
    if (!progress.cards.some(id => ['eclipse', 'iron'].includes(id)) && zone !== 'tower9' && !['eclipse', 'iron'].includes(battle?.enemy.id ?? ''))
        versions.push(28);
    if (!progress.cards.some(id => ['quartz', 'harpy', 'scarab', 'leviathan'].includes(id)) && !['tower7', 'tower8'].includes(zone) && !['quartz', 'harpy', 'scarab', 'leviathan'].includes(battle?.enemy.id ?? ''))
        versions.push(27);
    if (!bag.gathered.some(id => id.startsWith('forest-')))
        versions.push(26);
    if (!progress.cards.some(id => ['thorn', 'ray', 'tide', 'phoenix'].includes(id)) && zone !== 'tower5' && zone !== 'tower6')
        versions.push(25);
    const originalVersion = schemaBackupVersions[schema - 1];
    if (originalVersion !== undefined)
        versions.push(originalVersion);
    return versions.map(version => SAVE_KEY + '.v0.0.' + version + '-backup');
}
export function preserveLegacyBackups(storage: StoragePort, old: string | null, decodeSave: (raw: string) => Snapshot, economyMigration = false): void {
    if (!old)
        return;
    let record;
    try {
        record = JSON.parse(old);
    }
    catch {
        return;
    }
    if (!record || typeof record.schema !== 'number')
        return;
    const keys: string[] = [];
    if (record.progressionRules !== 1)
        keys.push(SAVE_KEY + '.pre-preview75');
    if (record.worldRules !== 3)
        keys.push(SAVE_KEY + '.pre-frontier');
    if (record.equipmentRules !== 3)
        keys.push(SAVE_KEY + '.pre-v0.9.0');
    if (![2, 3].includes(record.equipmentRules))
        keys.push(SAVE_KEY + '.pre-v0.8.6.1');
    if (record.developmentRules !== 1)
        keys.push(SAVE_KEY + '.pre-v0.8.4');
    if (record.skillMasteryRules !== 1)
        keys.push(SAVE_KEY + '.pre-v0.8.4.1');
    const previousCombat = combatRules.indexOf(record.combatRules);
    for (let i = previousCombat + 1; i < combatRules.length; i++) {
        keys.push(SAVE_KEY + '.pre-combat-2.' + String(combatRules[i]).slice(1));
    }
    if (record.schema === 19)
        keys.push(MIGRATION_BACKUP_KEY);
    if (economyMigration && record.economyRules === undefined)
        keys.push(ECONOMY_MIGRATION_BACKUP_KEY);
    if (keys.length === 0 && record.schema === SAVE_SCHEMA)
        return;
    let prior: Snapshot;
    try {
        prior = decodeSave(old);
    }
    catch {
        return;
    }
    if (record.schema <= 13)
        keys.push(...prototypeBackups(prior, record.schema));
    // Storage failures must reach writeSave before it can replace the source slot.
    let exactCopy = false;
    for (const key of keys) {
        const existing = storage.getItem(key);
        if (existing === null) {
            storage.setItem(key, old);
            exactCopy = true;
        }
        else if (existing === old)
            exactCopy = true;
    }
    // Historical slots are immutable. If they belong to an earlier campaign, or
    // an old schema already has current rule markers, preserve this migration too.
    if (!exactCopy && storage.getItem(LATEST_MIGRATION_BACKUP_KEY) !== old)
        storage.setItem(LATEST_MIGRATION_BACKUP_KEY, old);
}
