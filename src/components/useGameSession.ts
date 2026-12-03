import { useRef, useState } from 'react';
import { browserLoad } from '../game/save.ts';
import { normalizeSquad, type Battle, type BeastId, type Health } from '../game/battle.ts';
import type { Bag } from '../game/inventory.ts';
import type { Point, Zone } from '../game/world.ts';
import type { Respawns, LiveEncounter } from '../game/hunting.ts';
import type { SaveStatus } from '../game/autosave.ts';

// Owns persisted state only. Presentation state, timers and commands remain separate.
export function useGameSession() {
    const [loaded] = useState(browserLoad);
    const initial = loaded.snapshot;
    const [zone, setZone] = useState<Zone>(initial.zone);
    const position = useRef<Point>({ ...initial.position });
    const [mapPosition, setMapPosition] = useState<Point>({ ...initial.position });
    const [progress, setProgress] = useState(initial.progress);
    const [team, setTeam] = useState<BeastId[]>(initial.battle ? initial.team : normalizeSquad(initial.team));
    const [health, setHealth] = useState<Health>(initial.health);
    const [cleared, setCleared] = useState<string[]>(initial.cleared);
    const [battle, setBattle] = useState<Battle | null>(() => initial.battle ? { ...initial.battle, captureRoll: initial.battle.captureRoll ?? Math.random() } : null);
    const [respawns, setRespawns] = useState<Respawns>(initial.respawns ?? {});
    const [liveMap, setLiveMap] = useState<{ zone: Zone; live: LiveEncounter[] }>({ zone: initial.zone, live: [] });
    const [bag, setBag] = useState<Bag>(initial.bag);
    const [saveBlocked, setSaveBlocked] = useState(loaded.status === 'invalid' || loaded.status === 'unavailable');
    const [saveStatus, setSaveStatus] = useState<SaveStatus>(loaded.status === 'invalid' ? 'invalid' : loaded.status === 'unavailable' ? 'unavailable' : loaded.status === 'loaded' ? 'saved' : 'pending');
    return { initialLoad: loaded, zone, setZone, position, mapPosition, setMapPosition, progress, setProgress, team, setTeam, health, setHealth, cleared, setCleared, battle, setBattle, respawns, setRespawns, liveMap, setLiveMap, bag, setBag, saveBlocked, setSaveBlocked, saveStatus, setSaveStatus };
}
