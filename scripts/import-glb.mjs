import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync, renameSync, mkdirSync, existsSync } from 'node:fs';
import { basename, extname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
const root = fileURLToPath(new URL('../', import.meta.url));
export const MAX_GLB = 64 * 1024 * 1024;
// Self-contained GLB 2.0; no external dependencies or decoder setup.
export function inspectGLB(bytes) {
 if (!Buffer.isBuffer(bytes) || bytes.length < 28 || bytes.length > MAX_GLB || bytes.readUInt32LE(0)!==0x46546c67 || bytes.readUInt32LE(4)!==2 || bytes.readUInt32LE(8)!==bytes.length) throw Error('Ожидается корректный GLB 2.0 до 64 МБ.');
 const size=bytes.readUInt32LE(12); if(size%4 || size<4 || 20+size>bytes.length || bytes.readUInt32LE(16)!==0x4e4f534a) throw Error('Некорректный JSON chunk GLB.');
 const json=JSON.parse(bytes.toString('utf8',20,20+size));
 const offset=20+size;
 if(offset+8>bytes.length || bytes.readUInt32LE(offset+4)!==0x004e4942 || bytes.readUInt32LE(offset)%4 || offset+8+bytes.readUInt32LE(offset)!==bytes.length) throw Error('Ожидается встроенный BIN chunk.');
 if(json.asset?.version!=='2.0'||!Array.isArray(json.meshes)||!json.meshes.length||!Array.isArray(json.scenes)||!json.scenes.length||!Array.isArray(json.nodes)||!json.nodes.length)throw Error('GLB должен содержать 3D-сцену.');
 if(json.buffers?.length!==1||json.buffers[0].uri!==undefined||!Number.isInteger(json.buffers[0].byteLength)||json.buffers[0].byteLength<1||json.buffers[0].byteLength>bytes.readUInt32LE(offset)||bytes.readUInt32LE(offset)-json.buffers[0].byteLength>3)throw Error('Буфер GLB должен быть встроен.');
 if((json.images??[]).some(i=>i.uri!==undefined||!Number.isInteger(i.bufferView)||!['image/png','image/jpeg','image/webp'].includes(i.mimeType)))throw Error('Встрой текстуры PNG/JPEG/WebP в GLB.');
 const index=(n,items)=>Number.isInteger(n)&&n>=0&&n<(items?.length??0);
 if(json.animations!==undefined&&!Array.isArray(json.animations))throw Error('Некорректные анимации.');
 for(const a of json.animations??[]){
  if(!Array.isArray(a.samplers)||!a.samplers.length||!Array.isArray(a.channels)||!a.channels.length||a.samplers.some(s=>!index(s.input,json.accessors)||!index(s.output,json.accessors)||!['LINEAR','STEP','CUBICSPLINE'].includes(s.interpolation??'LINEAR'))||a.channels.some(c=>!index(c.sampler,a.samplers)||!index(c.target?.node,json.nodes)||!['translation','rotation','scale','weights'].includes(c.target?.path)))throw Error('Некорректный клип анимации.');
 }
 if(json.skins!==undefined&&!Array.isArray(json.skins))throw Error('Некорректный скелет.');
 for(const s of json.skins??[]){if(!Array.isArray(s.joints)||!s.joints.length||s.joints.some(j=>!index(j,json.nodes))||(s.inverseBindMatrices!==undefined&&!index(s.inverseBindMatrices,json.accessors))||(s.skeleton!==undefined&&!index(s.skeleton,json.nodes)))throw Error('Некорректный скелет.');}
 if(json.nodes.some(n=>n.skin!==undefined&&!index(n.skin,json.skins)))throw Error('Некорректная ссылка на скелет.');
 const unsupported=['KHR_draco_mesh_compression','EXT_meshopt_compression','KHR_texture_basisu','MSFT_texture_dds'];
 if([...(json.extensionsUsed??[]),...(json.extensionsRequired??[])].some(e=>unsupported.includes(e)))throw Error('Отключи Draco/Meshopt/KTX2/DDS при экспорте.');
 const allowed=['KHR_materials_unlit','KHR_texture_transform','KHR_materials_clearcoat','KHR_materials_emissive_strength','KHR_materials_specular','KHR_materials_ior','KHR_materials_transmission','KHR_materials_volume','KHR_materials_sheen','KHR_materials_iridescence','KHR_materials_anisotropy','KHR_mesh_quantization','EXT_texture_webp','KHR_lights_punctual'];
 if((json.extensionsRequired??[]).some(e=>!allowed.includes(e)))throw Error('Неподдерживаемое обязательное расширение glTF.');
 if(!(json.meshes.some(m=>m.primitives?.some(p=>Number.isInteger(p.attributes?.POSITION)))))throw Error('GLB не содержит геометрии.');
 for(const v of json.bufferViews??[]){const start=v.byteOffset??0;if(v.buffer!==0||!Number.isInteger(start)||start<0||!Number.isInteger(v.byteLength)||v.byteLength<1||start+v.byteLength>json.buffers[0].byteLength)throw Error('Некорректный bufferView.');}
 return json;
}
const marker=/export const MODEL_CATALOG: readonly ModelAsset\[\] = (\[[\s\S]*?\]);/;
export function importModel(source, name, radius=2, project=root){
 if(extname(source).toLowerCase()!=='.glb')throw Error('Нужен файл .glb');
 return importModelBytes(readFileSync(source),name,radius,project);
}
export function importModelBytes(bytes,name,radius=2,project=root){
 if(typeof name!=='string'||!name.trim()||name.trim().length>80)throw Error('Имя модели: 1–80 символов.');
 if(!Number.isFinite(radius)||radius<.25||radius>5)throw Error('Радиус: от 0.25 до 5 игровых единиц.');
 inspectGLB(bytes);
 const hash=createHash('sha256').update(bytes).digest('hex');
 const catalogPath=join(project,'src/game/modelCatalog.ts'), text=readFileSync(catalogPath,'utf8'), match=text.match(marker);if(!match)throw Error('Каталог моделей повреждён.');
 const records=JSON.parse(match[1]);
 const existing=records.find(r=>r.sha256===hash&&r.radius===radius);if(existing){const path=join(project,'public',existing.file);if(!existsSync(path)||createHash('sha256').update(readFileSync(path)).digest('hex')!==hash){mkdirSync(join(project,'public/models'),{recursive:true});writeFileSync(path,bytes);}return existing;}
 const id=Math.max(0,...records.map(r=>r.id))+1;if(id>10000)throw Error('Лимит каталога.');
 const file=`models/${hash}.glb`,entry={id,name:name.trim(),file,sha256:hash,radius};
 mkdirSync(join(project,'public/models'),{recursive:true});const target=join(project,'public',file);if(!existsSync(target)||!readFileSync(target).equals(bytes))writeFileSync(target,bytes);
 records.push(entry);const formatted='['+records.map(r=>'{ '+Object.entries(r).map(([k,v])=>`${JSON.stringify(k)}: ${JSON.stringify(v)}`).join(', ')+' }').join(', ')+']';const temp=catalogPath+'.tmp';writeFileSync(temp,text.replace(marker,()=>`export const MODEL_CATALOG: readonly ModelAsset[] = ${formatted};`));renameSync(temp,catalogPath);return entry;
}
if(process.argv[1]&&pathToFileURL(resolve(process.argv[1])).href===import.meta.url){try{const [source,name,radius,...rest]=process.argv.slice(2);if(!source||rest.length)throw Error('npm run import:glb -- "C:/path/house.glb" "Название" 2');const result=importModel(source,name??basename(source,'.glb'),radius===undefined?2:Number(radius));console.log(`Модель #${result.id} «${result.name}» добавлена. Открой F8 → Модели Blender. Радиус ${result.radius}.`);}catch(e){console.error(e.message);process.exitCode=1;}}
