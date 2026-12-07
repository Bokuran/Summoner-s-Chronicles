// Own native resources per scene. A WASM ownership trap can leave an object
// partially freed or borrowed. Never reuse or retry freeing that object.
// A fault quarantines only the affected engine for the current page session.
// A connected upward-facing triangle surface derived exclusively from the canonical walkable domain.
function groundMesh({ limit, free }) {
    const n = Math.ceil(2 * limit / .5), step = 2 * limit / n;
    const positions = [], indices = [], vertices = new Map();
    const p = (i, j) => ({ x: -limit + i * step, z: -limit + j * step });
    const index = (i, j) => {
        const key = i + ':' + j;
        if (!vertices.has(key)) {
            vertices.set(key, positions.length / 3);
            const q = p(i, j); positions.push(q.x, 0, q.z);
        }
        return vertices.get(key);
    };
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
        if (![p(i,j), p(i+1,j), p(i,j+1), p(i+1,j+1), p(i+.5,j+.5)].every(free)) continue;
        const a=index(i,j), b=index(i+1,j), c=index(i,j+1), d=index(i+1,j+1);
        indices.push(a,c,b,b,c,d);
    }
    return {positions, indices};
}
export function makeWorldEngineFactory({RAPIER, init, NavMeshQuery, generateSoloNavMesh, YUKA}, report=console.warn) {
    const disabled = new Set();
    let rapierInit, recastInit;
    function fault(name, stage, error) {
        disabled.add(name);
        try { report('[World engines] '+name+' '+stage+'; local fallback until reload:',error); } catch { /* diagnostics cannot break the scene */ }
    }
    function release(name, stage, resource, method) {
        if (!resource) return true;
        try { resource[method](); return true; }
        catch (error) { fault(name,stage,error); return false; }
    }
    return async function createWorldEngines(config) {
        const status = {rapier:false,recast:false,yuka:false};
        let physics, navMesh, query, vehicle, target, disposed=false, disposalOK=true;
        function dropPhysics() {
            const world=physics; physics=undefined; status.rapier=false;
            return release('rapier','dispose',world,'free');
        }
        function dropNavigation() {
            const q=query, mesh=navMesh; query=navMesh=undefined; status.recast=false;
            // Query must be released before its mesh; isolate both failures.
            const a=release('recast','query dispose',q,'destroy');
            // If the query remains borrowed, destroying its mesh is unsafe.
            const b=a ? release('recast','mesh dispose',mesh,'destroy') : false;
            return a&&b;
        }
        if (!disabled.has('rapier')) try {
            await (rapierInit ??= Promise.resolve().then(()=>RAPIER.init()));
            if (!disabled.has('rapier')) {
                physics=new RAPIER.World({x:0,y:-9.81,z:0});
                for (const o of config.obstacles) {
                    const parts=o.parts??[{shape:'circle',x:o.x,z:o.z,radius:o.radius}];
                    for (const p of parts) {
                        let desc;
                        if (p.shape==='box') {
                            // Rounded corners match the canonical disk-vs-box test. Older compatible
                            // APIs can use a conservative enlarged box; canonical validation still wins.
                            desc=typeof RAPIER.ColliderDesc.roundCuboid==='function'
                                ? RAPIER.ColliderDesc.roundCuboid(p.halfX,1,p.halfZ,.42)
                                : RAPIER.ColliderDesc.cuboid(p.halfX+.42,1,p.halfZ+.42);
                            desc.setRotation({x:0,y:Math.sin(p.rotation/2),z:0,w:Math.cos(p.rotation/2)});
                        } else desc=RAPIER.ColliderDesc.cylinder(1,p.radius+.42);
                        physics.createCollider(desc.setTranslation(p.x,1,p.z));
                    }
                }
                physics.step();
                status.rapier=true;
            }
        } catch(error) { fault('rapier','init',error); disposalOK=dropPhysics()&&disposalOK; }
        if (!disabled.has('recast')) try {
            await (recastInit ??= Promise.resolve().then(()=>init()));
            if (!disabled.has('recast')) {
                const {positions,indices}=groundMesh(config);
                const result=generateSoloNavMesh(positions,indices,{cs:.2,ch:.1,walkableRadius:1,walkableHeight:10,walkableClimb:1});
                if (!result.success) throw new Error('Navmesh generation failed');
                navMesh=result.navMesh;
                query=new NavMeshQuery(navMesh);
                status.recast=true;
            }
        } catch(error) { fault('recast','init',error); disposalOK=dropNavigation()&&disposalOK; }
        if (!disabled.has('yuka')) try {
            vehicle=new YUKA.Vehicle(); vehicle.maxSpeed=3.5; vehicle.maxForce=12;
            target=new YUKA.Vector3();
            vehicle.steering.add(new YUKA.ArriveBehavior(target,1.5,.1));
            status.yuka=true;
        } catch(error) { fault('yuka','init',error); vehicle=target=undefined; }
        function segmentClear(a,b) {
            if (disposed || !physics || disabled.has('rapier')) return false;
            const length=Math.hypot(b.x-a.x,b.z-a.z);
            if (length<1e-6) return true;
            try {
                const ray=new RAPIER.Ray({x:a.x,y:1,z:a.z},{x:(b.x-a.x)/length,y:0,z:(b.z-a.z)/length});
                return physics.castRay(ray,length,true)==null;
            } catch(error) {
                fault('rapier','ray query',error); status.rapier=false;
                // Release once during scene teardown, after the failed call has unwound.
                return false;
            }
        }
        function findPath(a,b) {
            if (disposed || !query || disabled.has('recast')) return [];
            try {
                const result=query.computePath({x:a.x,y:0,z:a.z},{x:b.x,y:0,z:b.z});
                if (!result.success || !Array.isArray(result.path)) return [];
                const points=result.path.map(p=>({x:p.x,z:p.z})).filter(p=>Math.hypot(p.x-a.x,p.z-a.z)>.1);
                if (!points.length || Math.hypot(points.at(-1).x-b.x,points.at(-1).z-b.z)>.7) return [];
                points.push(b);
                // Without Rapier, the caller still validates all segments against canonical collisions.
                return !status.rapier || disabled.has('rapier') || points.every((p,i)=>segmentClear(i?points[i-1]:a,p)) ? points : [];
            } catch(error) { fault('recast','path query',error); status.recast=false; return []; }
        }
        function steer(p,q,v,dt) {
            if (disposed || !vehicle || disabled.has('yuka')) return {x:NaN,z:NaN};
            try {
                vehicle.position.set(p.x,0,p.z); vehicle.velocity.set(v.x,0,v.z); target.set(q.x,0,q.z);
                vehicle.update(dt);
                return {x:vehicle.velocity.x,z:vehicle.velocity.z};
            } catch(error) { fault('yuka','steering',error); status.yuka=false; return {x:NaN,z:NaN}; }
        }
        return {status,...(query?{findPath}:{}),...(vehicle?{steer}:{}),segmentClear,
            dispose() {
                if (disposed) return disposalOK;
                disposed=true;
                vehicle=target=undefined; status.yuka=false;
                const navOK=dropNavigation(), physicsOK=dropPhysics();
                disposalOK=disposalOK&&navOK&&physicsOK;
                return disposalOK;
            }
        };
    };
}
