import type {FxTexture} from './elementalFx.ts';

// Deterministic, locally generated soft sprites. No downloads or animation state.
export type ParticleMaterial=FxTexture|'smoke'|'dust'|'mist';
export const TEXTURE_SIZE=80;
export const TEXTURE_CACHE_LIMIT=72;
const limit=(v:number)=>Math.max(0,Math.min(1,v));
const smooth=(v:number)=>{const t=limit(v);return t*t*(3-2*t);};
function hash(x:number,y:number,seed:number){let n=Math.imul(x+seed*19,374761393)+Math.imul(y+seed*31,668265263);n=Math.imul(n^(n>>>13),1274126177);return ((n^(n>>>16))>>>0)/4294967295;}
function noise(x:number,y:number,seed:number){const a=Math.floor(x),b=Math.floor(y),u=smooth(x-a),v=smooth(y-b);return (hash(a,b,seed)*(1-u)+hash(a+1,b,seed)*u)*(1-v)+(hash(a,b+1,seed)*(1-u)+hash(a+1,b+1,seed)*u)*v;}
function cloud(x:number,y:number,seed:number){return noise(x*3+12,y*3+12,seed)*.55+noise(x*7+21,y*7+21,seed+7)*.30+noise(x*15+39,y*15+39,seed+13)*.15;}
const colors=(hex:string)=>/^#[0-9a-f]{6}$/i.test(hex)?[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)):[180,215,255];
export function texturePixels(material:ParticleMaterial,color:string,variant=0){
 const size=TEXTURE_SIZE, data=new Uint8ClampedArray(size*size*4),base=colors(color),seed=1+Math.abs(Math.trunc(variant))%3;
 for(let j=0;j<size;j++)for(let i=0;i<size;i++){
  const x=(i+.5)/size*2-1,y=(j+.5)/size*2-1,r=Math.hypot(x,y),n=cloud(x,y,seed),edge=smooth((.98-r)/.25);
  let a=0,hot=.1,shade=1;
  switch(material){
   case 'smoke':case 'dust':case 'mist':{
    const d=Math.hypot(x*(material==='mist'?.78:1),y*(material==='mist'?1.7:1));
    a=smooth((1-d+(n-.5)*.45)/.72)*(.25+.75*n)*edge;
    hot=material==='mist'?.35:.06;shade=material==='smoke'?.25+n*.55:material==='dust'?.48+n*.48:.68+n*.32;break;
   }
   case 'embers':{
    const lean=(noise(y*4+10,seed,seed)-.5)*.42, width=.12+.48*smooth((y+.82)/1.45),d=Math.hypot((x-lean)/width,(y-.03)*1.12);
    a=smooth((1-d+(n-.5)*.38)/.58)*edge;hot=smooth((.8-d)*1.7)*.87;shade=.65+n*.35;break;
   }
   case 'splash':{
    const d=Math.hypot(x/(.30+.24*smooth(y+.45)),(y+.08)*1.18), rim=Math.exp(-Math.pow((d-.82)*9,2));
    a=smooth((1-d)/.19)*(.32+.45*rim)+Math.exp(-((x+.15)**2*85+(y+.28)**2*12))*.65;hot=limit(rim*.65+Math.exp(-((x+.15)**2*90+(y+.28)**2*15)));a*=edge;break;
   }
   case 'gust':{const bend=y+Math.sin(x*3+seed)*.23,d=Math.abs(bend);a=Math.exp(-d*d*30)*smooth((1-Math.abs(x))/.48)*(.3+n*.65)*edge;hot=.5;break;}
   case 'sparks':{const d=Math.hypot(x*1.1,y*3.4);a=Math.exp(-d*d*7)*edge;hot=.9;break;}
   case 'leaves':{const d=Math.abs(y)/(Math.max(.04,.40*(1-x*x)))+Math.abs(x)*.28;a=smooth((1-d)/.15)*edge;hot=Math.exp(-Math.abs(y)*35)*.6;shade=.55+n*.4+(y<0?.12:0);break;}
   case 'shards':case 'crystal':case 'frost':{
    const d=Math.abs(x)*1.8+Math.abs(y)*.88;a=smooth((.94-d)/.12)*edge;hot=material==='shards'?.04:Math.max(0,.52-Math.abs(x+.12)*2);shade=(x<-.10?.88:x<.13?.60:.38)+n*.16;
    if(material==='frost'){a*=.65+.35*n;hot=.24+n*.52;shade=.70+n*.27;}break;
   }
   case 'astral':{a=(Math.exp(-r*r*11)*.85+Math.exp(-Math.abs(x)*21-Math.abs(y)*3)*.22+Math.exp(-Math.abs(y)*21-Math.abs(x)*3)*.22)*edge;hot=Math.exp(-r*r*19)*.92;break;}
  }
  const k=(j*size+i)*4;for(let ch=0;ch<3;ch++)data[k+ch]=Math.round(limit((base[ch]*shade*(1-hot)+255*hot)/255)*255);data[k+3]=Math.round(limit(a)*255);
 }
 return data;
}
const cache=new WeakMap<Document,Map<string,HTMLCanvasElement>>();
function sprite(doc:Document,material:ParticleMaterial,color:string,variant:number){
 let entries=cache.get(doc);if(!entries){entries=new Map();cache.set(doc,entries);}
 const v=Math.abs(Math.trunc(variant))%3,key=`${material}:${color}:${v}`,old=entries.get(key);if(old){entries.delete(key);entries.set(key,old);return old;}
 const canvas=doc.createElement('canvas');canvas.width=canvas.height=TEXTURE_SIZE;const g=canvas.getContext('2d');if(!g)return null;
 const pixels=g.createImageData(TEXTURE_SIZE,TEXTURE_SIZE);pixels.data.set(texturePixels(material,color,v));g.putImageData(pixels,0,0);
 entries.set(key,canvas);if(entries.size>TEXTURE_CACHE_LIMIT){const first=entries.keys().next().value;if(first!==undefined)entries.delete(first);}return canvas;
}
export function textureStamp(c:CanvasRenderingContext2D,material:ParticleMaterial,color:string,variant:number,x:number,y:number,rx:number,ry:number,angle:number,opacity:number,emissive=false){
 if(opacity<=.002||rx<=0||ry<=0)return;const doc=c.canvas?.ownerDocument;if(!doc)return;const image=sprite(doc,material,color,variant);if(!image)return;
 c.save();c.translate(x,y);c.rotate(angle);c.globalAlpha=limit(opacity);c.globalCompositeOperation=emissive?'lighter':'source-over';c.drawImage(image,-rx,-ry,rx*2,ry*2);c.restore();
}
