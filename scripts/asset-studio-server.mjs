import {importModelBytes, MAX_GLB} from './import-glb.mjs';
import {fileURLToPath} from 'node:url';
const root=fileURLToPath(new URL('../',import.meta.url));
export const ASSET_IMPORT_PATH='/__asset_studio/import';
// Only the local Vite development server may write assets. No paths supplied by the client.
export function assetStudioMiddleware(project=root){
 return async (req,res,next)=>{
  const url=new URL(req.url??'/', 'http://localhost');
  if(url.pathname!==ASSET_IMPORT_PATH)return next();
  const reply=(status,data)=>{res.statusCode=status;res.setHeader('Content-Type','application/json; charset=utf-8');res.setHeader('Cache-Control','no-store');res.end(JSON.stringify(data));};
  const host=req.headers.host??'';
  if(req.method!=='POST'||!/^((127\.0\.0\.1)|(localhost)):\d{1,5}$/.test(host)||req.headers.origin!==`http://${host}`||!['127.0.0.1','::1','::ffff:127.0.0.1'].includes(req.socket.remoteAddress)||req.headers['x-asset-studio']!=='1'||req.headers['content-type']!=='application/octet-stream')return reply(403,{error:'Импорт разрешён только из локального редактора Vite.'});
  const length=Number(req.headers['content-length']);
  if(!Number.isInteger(length)||length<28||length>MAX_GLB)return reply(413,{error:'GLB должен быть не больше 64 МБ.'});
  try{
   const chunks=[];let total=0;
   for await(const chunk of req){total+=chunk.length;if(total>MAX_GLB||total>length)throw Error('Превышен размер файла.');chunks.push(chunk);}
   if(total!==length)throw Error('Неполная загрузка файла.');
   const entry=importModelBytes(Buffer.concat(chunks,total),url.searchParams.get('name')??'',Number(url.searchParams.get('radius')),project);
   reply(200,{entry});
  }catch(e){if(!res.headersSent)reply(400,{error:e instanceof Error?e.message:'Ошибка импорта.'});}
 };
}
export function assetStudioPlugin(){return {name:'local-asset-studio',apply:'serve',configureServer(server){server.middlewares.use(assetStudioMiddleware(server.config.root));}};}
