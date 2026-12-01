import type {BeastId} from '../game/battle.ts';
export const PILOT_BEASTS=['aqua','moss','ember'] as const;
export type PilotBeast=typeof PILOT_BEASTS[number];
export type BeastMotionMode='idle'|'walk'|'run';
export const BEAST_FRAME_COUNTS={idle:4,walk:8,run:8} as const;
export function isPilotBeast(id:BeastId):id is PilotBeast{return (PILOT_BEASTS as readonly BeastId[]).includes(id);}
export type BeastMotionState={mode:BeastMotionMode;phase:number;idlePhase:number};
export const initialBeastMotion=():BeastMotionState=>({mode:'idle',phase:0,idlePhase:0});
const wrap=(n:number)=>n-Math.floor(n);
// Read only actual movement. Teleport/snap, paused frames and blocked movement never count as steps.
export function stepBeastMotion(state:BeastMotionState,distance:number,dt:number,enabled=true,paused=false):BeastMotionState {
 if(!enabled)return initialBeastMotion();
 if(paused||!Number.isFinite(dt)||dt<=0)return state;
 const elapsed=Math.min(.05,dt),speed=distance/dt;
 if(!Number.isFinite(speed)||speed<.05||speed>11.5)return {mode:'idle',phase:state.phase,idlePhase:wrap(state.idlePhase+elapsed/1.6)};
 const mode:BeastMotionMode=speed>=6.2?'run':'walk';
 // One cycle covers a little more ground during a run. Preserve the normalized gait on speed changes.
 const stride=mode==='run'?3.55:2.8;
 return {mode,phase:wrap(state.phase+distance/stride),idlePhase:state.idlePhase};
}
export function beastMotionFrame(state:BeastMotionState):number{return Math.min(BEAST_FRAME_COUNTS[state.mode]-1,Math.floor((state.mode==='idle'?state.idlePhase:state.phase)*BEAST_FRAME_COUNTS[state.mode]));}
