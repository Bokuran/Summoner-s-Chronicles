import {decodeSave,encodeSave,SAVE_KEY,PRE_STABILITY_SAVE_KEY,PRE_SUMMONER_SAVE_KEY,PRE_EXPLORATION_SAVE_KEY,PRE_GEAR_SAVE_KEY,PRE_RESOURCE_SAVE_KEY,PRE_LOOT_SAVE_KEY,PRE_HUNT_SAVE_KEY,type Snapshot,type StoragePort} from './save.ts';
export const IMPORT_BACKUP_KEY=SAVE_KEY+'.before-import';
export const MAX_IMPORT_BYTES=2*1024*1024;
export function readImport(raw:string):Snapshot {
  if(new TextEncoder().encode(raw).length>MAX_IMPORT_BYTES)throw new Error('Файл слишком большой (максимум 2 МБ).');
  return decodeSave(raw.replace(/^\uFEFF/,''));
}
export function exportSnapshot(s:Snapshot):string {const raw=encodeSave(s);decodeSave(raw);return raw;}
// Validate the incoming record before touching storage. Preserve the current live snapshot
// or the original unreadable bytes if autosave is blocked. Never overwrite older version slots.
export function replaceSave(storage:StoragePort,raw:string,current:Snapshot|null):boolean {
  try{
    const incoming=exportSnapshot(readImport(raw));
    const prior=current?exportSnapshot(current):[SAVE_KEY,PRE_STABILITY_SAVE_KEY,PRE_SUMMONER_SAVE_KEY,PRE_EXPLORATION_SAVE_KEY,PRE_GEAR_SAVE_KEY,PRE_RESOURCE_SAVE_KEY,PRE_LOOT_SAVE_KEY,PRE_HUNT_SAVE_KEY].map(k=>storage.getItem(k)).find(v=>v!==null);
    if(prior!=null)storage.setItem(IMPORT_BACKUP_KEY,prior);
    storage.setItem(SAVE_KEY,incoming);
    return true;
  }catch{return false;}
}
