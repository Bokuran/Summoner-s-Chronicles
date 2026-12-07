import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
const url=process.argv[2]?pathToFileURL(process.argv[2]):new URL('../src/integrations/generated/engines-v2.mjs',import.meta.url);
if(!existsSync(url)){console.error('Run npm run install:world-engines first');process.exit(1);}
const {createWorldEngines}=await import(url.href);
for(let scene=0;scene<5;scene++){
const boxes=[{shape:'box',x:-2,z:5,halfX:.4,halfZ:1.2,rotation:0},{shape:'box',x:2,z:5,halfX:.4,halfZ:1.2,rotation:0}];
const engines=await createWorldEngines({limit:8,obstacles:[{x:0,z:0,radius:1},{x:0,z:5,radius:3.3,parts:boxes}],free:p=>Math.abs(p.x)<=8&&Math.abs(p.z)<=8&&Math.hypot(p.x,p.z)>=1.42&&!boxes.some(b=>Math.hypot(Math.max(0,Math.abs(p.x-b.x)-b.halfX),Math.max(0,Math.abs(p.z-b.z)-b.halfZ))<.42)});
try {
    assert.deepEqual(engines.status,{rapier:true,recast:true,yuka:true});
    assert.equal(engines.segmentClear({x:-4,z:0},{x:4,z:0}),false);
    assert.equal(engines.segmentClear({x:-4,z:3},{x:4,z:3}),true);
    assert.equal(engines.segmentClear({x:0,z:3},{x:0,z:7}),true,'compound gap stays open');
    assert.equal(engines.segmentClear({x:2,z:3},{x:2,z:7}),false,'box blocks a ray');
    const path=engines.findPath({x:-4,z:0},{x:4,z:0});
    assert.ok(path.length>1,'Recast should route around obstacle');
    const v=engines.steer({x:0,z:3},{x:3,z:3},{x:0,z:0},.05);
    assert.ok(Number.isFinite(v.x)&&v.x>0&&Number.isFinite(v.z));
    for(let i=0;i<30;i++){
        assert.equal(engines.segmentClear({x:-4,z:0},{x:4,z:0}),false);
        assert.ok(engines.findPath({x:-4,z:0},{x:4,z:0}).length>1);
        engines.steer({x:0,z:3},{x:3,z:3},{x:0,z:0},.016);
    }
    assert.deepEqual(engines.status,{rapier:true,recast:true,yuka:true},'no engine may silently degrade during native smoke');
} finally {assert.equal(engines.dispose(),true,'native scene teardown must succeed');assert.equal(engines.dispose(),true,'repeated disposal must be safe');}
}
console.log('Rapier, Recast, Yuka: 5 native create/query/dispose cycles PASS.');
