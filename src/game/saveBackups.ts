import { SAVE_KEY, MIGRATION_BACKUP_KEY } from './saveKeys.ts';
import { RARE_FOREST_RESOURCES } from './inventory.ts';
import { LEGACY_QUEST_IDS } from './quests.ts';
import type { Snapshot, StoragePort } from './save.ts';
// The decoder is injected so historical backups cannot depend on the storage facade at runtime.
export function preserveLegacyBackups(storage: StoragePort, old: string | null, decodeSave: (raw: string) => Snapshot): void {
    if (old && storage.getItem(SAVE_KEY + '.pre-v0.8.6.1') === null) {
        try {
            if (JSON.parse(old).equipmentRules !== 2) {
                decodeSave(old);
                storage.setItem(SAVE_KEY + '.pre-v0.8.6.1', old);
            }
        }
        catch { /* Invalid record. */ }
    }
    let previousSchema: unknown;
    try {
        previousSchema = old ? JSON.parse(old).schema : undefined;
    }
    catch { /* invalid previous record */ }
    if (old && storage.getItem(SAVE_KEY + '.pre-v0.8.4') === null) {
        try {
            if (JSON.parse(old).developmentRules !== 1) {
                decodeSave(old);
                storage.setItem(SAVE_KEY + '.pre-v0.8.4', old);
            }
        }
        catch { /* Invalid record. */ }
    }
    if (old && storage.getItem(SAVE_KEY + '.pre-v0.8.4.1') === null) {
        try {
            if (JSON.parse(old).skillMasteryRules !== 1) {
                decodeSave(old);
                storage.setItem(SAVE_KEY + '.pre-v0.8.4.1', old);
            }
        }
        catch { /* Invalid record. */ }
    }
    // Retain the exact pre-COMBAT save before replacing it with a new ruleset.
    if (old && storage.getItem(SAVE_KEY + '.pre-combat-2.1') === null) {
        let eligible = false;
        try {
            eligible = ![21, 22, 23, 24, 25, 26, 27, 28, 210].includes(JSON.parse(old).combatRules);
            if (eligible)
                decodeSave(old);
        }
        catch {
            eligible = false;
        }
        if (eligible)
            storage.setItem(SAVE_KEY + '.pre-combat-2.1', old);
    }
    if (old && storage.getItem(SAVE_KEY + '.pre-combat-2.2') === null) {
        try {
            if (![22, 23, 24, 25, 26, 27, 28, 210].includes(JSON.parse(old).combatRules)) {
                decodeSave(old);
                storage.setItem(SAVE_KEY + '.pre-combat-2.2', old);
            }
        }
        catch { /* Invalid record is not a rollback point. */ }
    }
    if (old && storage.getItem(SAVE_KEY + '.pre-combat-2.3') === null) {
        try {
            if (![23, 24, 25, 26, 27, 28, 210].includes(JSON.parse(old).combatRules)) {
                decodeSave(old);
                storage.setItem(SAVE_KEY + '.pre-combat-2.3', old);
            }
        }
        catch { /* Invalid record is not a rollback point. */ }
    }
    if (old && storage.getItem(SAVE_KEY + '.pre-combat-2.4') === null) {
        try {
            if (![24, 25, 26, 27, 28, 210].includes(JSON.parse(old).combatRules)) {
                decodeSave(old);
                storage.setItem(SAVE_KEY + '.pre-combat-2.4', old);
            }
        }
        catch { /* Invalid record. */ }
    }
    if (old && storage.getItem(SAVE_KEY + '.pre-combat-2.5') === null) {
        try {
            if (![25, 26, 27, 28, 210].includes(JSON.parse(old).combatRules)) {
                decodeSave(old);
                storage.setItem(SAVE_KEY + '.pre-combat-2.5', old);
            }
        }
        catch { /* Invalid record. */ }
    }
    if (old && storage.getItem(SAVE_KEY + '.pre-combat-2.6') === null) {
        try {
            if (![26, 27, 28, 210].includes(JSON.parse(old).combatRules)) {
                decodeSave(old);
                storage.setItem(SAVE_KEY + '.pre-combat-2.6', old);
            }
        }
        catch { /* Invalid record. */ }
    }
    if (old && storage.getItem(SAVE_KEY + '.pre-combat-2.7') === null) {
        try {
            if (![27, 28, 210].includes(JSON.parse(old).combatRules)) {
                decodeSave(old);
                storage.setItem(SAVE_KEY + '.pre-combat-2.7', old);
            }
        }
        catch { /* Invalid record. */ }
    }
    if (old && storage.getItem(SAVE_KEY + '.pre-combat-2.8') === null) {
        try {
            if (![28, 210].includes(JSON.parse(old).combatRules)) {
                decodeSave(old);
                storage.setItem(SAVE_KEY + '.pre-combat-2.8', old);
            }
        }
        catch { /* Invalid record. */ }
    }
    if (old && storage.getItem(SAVE_KEY + '.pre-combat-2.10') === null) {
        try {
            if (JSON.parse(old).combatRules !== 210) {
                decodeSave(old);
                storage.setItem(SAVE_KEY + '.pre-combat-2.10', old);
            }
        }
        catch { /* Invalid record. */ }
    }
    if (old && previousSchema === 19 && storage.getItem(MIGRATION_BACKUP_KEY) === null) {
        try {
            decodeSave(old);
            storage.setItem(MIGRATION_BACKUP_KEY, old);
        }
        catch { /* An invalid slot is not a rollback point. */ }
    }
    if (old && typeof previousSchema === 'number' && previousSchema <= 13) {
        if (storage.getItem(SAVE_KEY + '.v0.0.35-backup') === null) {
            try {
                if (JSON.parse(old).schema === 13) {
                    decodeSave(old);
                    storage.setItem(SAVE_KEY + '.v0.0.35-backup', old);
                }
            }
            catch { /* invalid prior record */ }
        }
        if (storage.getItem(SAVE_KEY + '.v0.0.34-backup') === null) {
            try {
                decodeSave(old);
                storage.setItem(SAVE_KEY + '.v0.0.34-backup', old);
            }
            catch { /* invalid prior record */ }
        }
        if (storage.getItem(SAVE_KEY + '.v0.0.33-backup') === null) {
            try {
                const prior = decodeSave(old);
                if (!prior.bag.gathered.some(id => RARE_FOREST_RESOURCES.some(r => r.id === id)))
                    storage.setItem(SAVE_KEY + '.v0.0.33-backup', old);
            }
            catch { /* invalid prior */ }
        }
        if (storage.getItem(SAVE_KEY + '.v0.0.32-backup') === null) {
            try {
                const prior = decodeSave(old);
                if (!prior.bag.crafted.some(id => ['runeblade', 'runeguard', 'starcore', 'oathring'].includes(id)) && !['silver', 'rune'].some(id => Object.hasOwn(prior.bag.economy?.bought ?? {}, id) || Object.hasOwn(prior.bag.economy?.sold ?? {}, id) || Object.hasOwn(prior.bag.items, id)))
                    storage.setItem(SAVE_KEY + '.v0.0.32-backup', old);
            }
            catch { /* invalid prior */ }
        }
        if (storage.getItem(SAVE_KEY + '.v0.0.31-backup') === null) {
            try {
                const prior = decodeSave(old);
                if ((prior.bag.quests?.accepted ?? []).every(id => (LEGACY_QUEST_IDS as readonly string[]).includes(id)))
                    storage.setItem(SAVE_KEY + '.v0.0.31-backup', old);
            }
            catch { /* invalid prior */ }
        }
        if (storage.getItem(SAVE_KEY + '.v0.0.30-backup') === null) {
            try {
                const prior = decodeSave(old);
                if (prior.bag.storyStep === undefined)
                    storage.setItem(SAVE_KEY + '.v0.0.30-backup', old);
            }
            catch { /* invalid prior */ }
        }
        if (storage.getItem(SAVE_KEY + '.v0.0.29-backup') === null) {
            try {
                const prior = decodeSave(old);
                if (!prior.progress.cards.includes('aether') && prior.zone !== 'tower10' && prior.battle?.enemy.id !== 'aether')
                    storage.setItem(SAVE_KEY + '.v0.0.29-backup', old);
            }
            catch { /* invalid prior */ }
        }
        if (storage.getItem(SAVE_KEY + '.v0.0.28-backup') === null) {
            try {
                const prior = decodeSave(old);
                if (!prior.progress.cards.some(id => ['eclipse', 'iron'].includes(id)) && prior.zone !== 'tower9' && !['eclipse', 'iron'].includes(prior.battle?.enemy.id ?? ''))
                    storage.setItem(SAVE_KEY + '.v0.0.28-backup', old);
            }
            catch { /* invalid prior */ }
        }
        if (storage.getItem(SAVE_KEY + '.v0.0.27-backup') === null) {
            try {
                const prior = decodeSave(old);
                if (!prior.progress.cards.some(id => ['quartz', 'harpy', 'scarab', 'leviathan'].includes(id)) && !['tower7', 'tower8'].includes(prior.zone) && !['quartz', 'harpy', 'scarab', 'leviathan'].includes(prior.battle?.enemy.id ?? ''))
                    storage.setItem(SAVE_KEY + '.v0.0.27-backup', old);
            }
            catch { /* invalid prior */ }
        }
        if (storage.getItem(SAVE_KEY + '.v0.0.26-backup') === null) {
            try {
                const prior = decodeSave(old);
                if (!prior.bag.gathered.some(id => id.startsWith('forest-')))
                    storage.setItem(SAVE_KEY + '.v0.0.26-backup', old);
            }
            catch { /* invalid prior record */ }
        }
        if (storage.getItem(SAVE_KEY + '.v0.0.25-backup') === null) {
            try {
                const prior = decodeSave(old);
                if (!prior.progress.cards.some(id => ['thorn', 'ray', 'tide', 'phoenix'].includes(id)) && prior.zone !== 'tower5' && prior.zone !== 'tower6')
                    storage.setItem(SAVE_KEY + '.v0.0.25-backup', old);
            }
            catch { /* Do not copy invalid record. */ }
        }
        let schema: unknown;
        try {
            schema = JSON.parse(old).schema;
        }
        catch { /* invalid legacy record */ }
        const backup = schema === 1 ? '.v0.0.8-backup' : schema === 2 ? '.v0.0.9-backup' : schema === 3 ? '.v0.0.10-backup' : schema === 4 ? '.v0.0.11-backup' : schema === 5 ? '.v0.0.12-backup' : schema === 6 ? '.v0.0.13-backup' : schema === 7 ? '.v0.0.15-backup' : schema === 8 ? '.v0.0.16-backup' : schema === 9 ? '.v0.0.17-backup' : schema === 10 ? '.v0.0.18-backup' : schema === 11 ? '.v0.0.19-backup' : schema === 12 ? '.v0.0.20-backup' : null;
        if (backup && storage.getItem(SAVE_KEY + backup) === null)
            storage.setItem(SAVE_KEY + backup, old);
    }
}
