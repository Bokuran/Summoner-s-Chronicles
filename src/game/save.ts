import { activateWallet, activateProgressHistory } from './wallet.ts';
import { initialProgress, type Battle, type BeastId, type Health, type Progress } from './battle.ts';
import { emptyBag, type Bag } from './inventory.ts';
import { NEW_GAME_START, START, type Point, type Zone } from './world.ts';
import type { Respawns } from './hunting.ts';
import { encodeSave, decodeSave } from './saveCodec.ts';
export { encodeSave, decodeSave } from './saveCodec.ts';
import { SAVE_KEY, readSaveSlot } from './saveKeys.ts';
export { LEGACY_SAVE_KEY, PREVIOUS_SAVE_KEY, PRE_HUNT_SAVE_KEY, PRE_LOOT_SAVE_KEY, PRE_RESOURCE_SAVE_KEY, PRE_GEAR_SAVE_KEY, PRE_EXPLORATION_SAVE_KEY, PRE_SUMMONER_SAVE_KEY, PRE_STABILITY_SAVE_KEY, SAVE_KEY, SAVE_SCHEMA, MIGRATION_BACKUP_KEY, LATEST_MIGRATION_BACKUP_KEY, ECONOMY_MIGRATION_BACKUP_KEY } from './saveKeys.ts';
import { preserveLegacyBackups } from './saveBackups.ts';
export type Snapshot = {
    zone: Zone;
    position: Point;
    progress: Progress;
    team: BeastId[];
    health: Health;
    cleared: string[];
    respawns?: Respawns;
    bag: Bag;
    battle: Battle | null;
};
export type StoragePort = Pick<Storage, 'getItem' | 'setItem'>;
export type LoadResult = {
    snapshot: Snapshot;
    status: 'new' | 'loaded' | 'invalid' | 'unavailable';
};
export function freshSnapshot(zone: 'city' | 'clearing' = 'city'): Snapshot { return { zone, position: { ...(zone === 'city' ? NEW_GAME_START : START) }, progress: { ...initialProgress, cards: ['aqua'], defeated: [], beastXp: { aqua: 0 } }, team: ['aqua'], health: {}, cleared: [], bag: emptyBag(), battle: null }; }
export function loadSave(storage: StoragePort): LoadResult {
    let raw: string | null;
    try {
        raw = readSaveSlot(storage);
    }
    catch {
        return { snapshot: freshSnapshot(), status: 'unavailable' };
    }
    if (raw === null)
        return { snapshot: freshSnapshot(), status: 'new' };
    try {
        return { snapshot: decodeSave(raw), status: 'loaded' };
    }
    catch {
        return { snapshot: freshSnapshot(), status: 'invalid' };
    }
}
export function writeSave(storage: StoragePort, s: Snapshot): boolean {
    try {
        const raw = encodeSave(s);
        decodeSave(raw);
        const old = readSaveSlot(storage);
        preserveLegacyBackups(storage, old, decodeSave, !!s.bag.wallet);
        storage.setItem(SAVE_KEY, raw);
        return true;
    }
    catch {
        return false;
    }
}
export function activateSnapshotEconomy(snapshot: Snapshot): Snapshot {
    const bag = activateWallet(snapshot.bag, snapshot.progress);
    const progress = activateProgressHistory(snapshot.progress);
    return bag === snapshot.bag && progress === snapshot.progress ? snapshot : { ...snapshot, bag, progress };
}
export function loadGameSession(storage: StoragePort): LoadResult {
    const loaded = loadSave(storage);
    return { ...loaded, snapshot: activateSnapshotEconomy(loaded.snapshot) };
}
export function browserLoad(): LoadResult {
    try {
        return loadGameSession(window.localStorage);
    }
    catch {
        return { snapshot: activateSnapshotEconomy(freshSnapshot()), status: 'unavailable' };
    }
}
export function browserWrite(s: Snapshot): boolean {
    try {
        return writeSave(window.localStorage, s);
    }
    catch {
        return false;
    }
}
