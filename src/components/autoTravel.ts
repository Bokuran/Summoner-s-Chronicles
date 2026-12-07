import {gateFor,type Point,type Zone} from '../game/world.ts';

// A scene that spawns inside a return gate must leave it before it can travel again.
// Once committed, the old scene must never write the shared player position again.
export function createAutoTravel(zone:Zone,spawn:Point){
 let arrivalGate=gateFor(spawn,zone),committed=false;
 return {
  get committed(){return committed;},
  step(previous:Point,next:Point,paused:boolean,travel:()=>boolean){
   if(committed||paused)return false;
   const gate=gateFor(next,zone);
   if(!gate){arrivalGate=null;return false;}
   if(gate===arrivalGate||Math.hypot(next.x-previous.x,next.z-previous.z)<=.0001)return false;
   if(!travel())return false;
   committed=true;return true;
  },
 };
}
