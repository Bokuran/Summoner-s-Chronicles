import { spawnSync } from 'node:child_process';
import { copyFileSync, mkdirSync, existsSync, renameSync, rmSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
const root=fileURLToPath(new URL('../',import.meta.url));
const packages=['@dimforge/rapier3d-compat','@recast-navigation/core','@recast-navigation/generators','yuka'];
const npm=process.env.npm_execpath;
if (!npm || !existsSync(npm)) { console.error('Use npm run install:world-engines'); process.exit(1); }
if (!process.argv.includes('--reuse')) {
    const r=spawnSync(process.execPath,[npm,'install','--save-exact','--no-audit','--no-fund',...packages],{cwd:root,stdio:'inherit'});
    if(r.error || r.status!==0) { console.error('Installation did not complete. Existing fallback remains available.'); process.exit(r.status||1); }
}
const directory=new URL('../src/integrations/generated/',import.meta.url);
const candidate=new URL('candidate.mjs',directory),active=new URL('engines-v2.mjs',directory);
mkdirSync(directory,{recursive:true});
// Never enable an untested native adapter, including on reinstall.
rmSync(active,{force:true});
rmSync(new URL('engines.mjs',directory),{force:true});
copyFileSync(new URL('./world-engines.template.mjs',import.meta.url),candidate);
try {
    const check=spawnSync(process.execPath,[fileURLToPath(new URL('./test-world-engines.mjs',import.meta.url)),fileURLToPath(candidate)],{cwd:root,stdio:'inherit'});
    if(check.error || check.status!==0){console.error('Native smoke test failed. Packages may be installed, but the game will retain its fallback.');process.exitCode=1;}
    else {renameSync(candidate,active);console.log('Native smoke test passed; adapter enabled. Restart Vite.');}
} finally {rmSync(candidate,{force:true});}
