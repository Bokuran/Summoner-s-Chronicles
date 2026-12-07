import type {WorldEngines, WorldEngineModule, WorldEngineConfig} from './worldEngineContract.ts';

// A scene never owns a late result after cleanup. Native disposal runs only
// after the current JS stack (including any in-flight physics query) has unwound.
export function createWorldEngineLifecycle(report:(message:string,error:unknown)=>void = console.warn) {
    let closed=false, active:WorldEngines|undefined;
    const scheduled=new WeakSet<WorldEngines>();
    function warn(message:string,error:unknown) { try {report(message,error);} catch { /* nonfatal */ } }
    function release(engine:WorldEngines) {
        if (scheduled.has(engine)) return;
        scheduled.add(engine);
        queueMicrotask(()=>{
            try {engine.dispose();} catch(error) {warn('[World engines] cleanup fallback',error);}
        });
    }
    return {
        async start(loader:()=>Promise<WorldEngineModule>,config:WorldEngineConfig) {
            try {
                const module=await loader();
                if(closed)return;
                const engine=await module.createWorldEngines(config);
                if(closed)release(engine);
                else {active=engine;console.info('[World engines]',engine.status);}
            } catch(error) {if(!closed)warn('[World engines] native fallback',error);}
        },
        get current(){return active;},
        close(){closed=true;const engine=active;active=undefined;if(engine)release(engine);}
    };
}
