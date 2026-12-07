import {SURFACE_SIZE,sceneryRandom,type SurfaceKind} from './worldScenery.ts';

// Repeatable local artwork. Draw wrapped details so textures meet at the edges.
export function paintSurface(kind:SurfaceKind):HTMLCanvasElement {
  const canvas=document.createElement('canvas');canvas.width=canvas.height=SURFACE_SIZE;
  const context=canvas.getContext('2d');if(!context)throw new Error('Canvas 2D unavailable');const ctx:CanvasRenderingContext2D=context;
  const s=SURFACE_SIZE, rng=sceneryRandom(8401+kind.charCodeAt(0)*137+kind.length*71);
  const base={grass:'#506b36',trail:'#98744d',paving:'#8e8d80',roof:'#9b9b9b',plaster:'#d4d0bf',masonry:'#8a8b81',water:'#38717c'}[kind];
  ctx.fillStyle=base;ctx.fillRect(0,0,s,s);
  function wrapped(x:number,y:number,draw:(x:number,y:number)=>void){for(const dx of [-s,0,s])for(const dy of [-s,0,s])draw(x+dx,y+dy);}
  function patch(x:number,y:number,r:number,c:string){wrapped(x,y,(a,b)=>{const g=ctx.createRadialGradient(a,b,0,a,b,r);g.addColorStop(0,c);g.addColorStop(1,c.slice(0,7)+'00');ctx.fillStyle=g;ctx.fillRect(a-r,b-r,r*2,r*2);});}
  function stroke(x:number,y:number,dx:number,dy:number,c:string,w:number){wrapped(x,y,(a,b)=>{ctx.strokeStyle=c;ctx.lineWidth=w;ctx.beginPath();ctx.moveTo(a,b);ctx.lineTo(a+dx,b+dy);ctx.stroke();});}
  if(kind==='paving'||kind==='masonry'||kind==='roof'){
    const roof=kind==='roof', wall=kind==='masonry', h=roof?32:wall?64:64, w=roof?64:wall?128:85.3333333333;
    ctx.fillStyle=roof?'#4b4b4b':wall?'#4c514b':'#50564e';ctx.fillRect(0,0,s,s);
    const colors=roof?['#a6a6a6','#b0b0b0','#929292','#bcbcbc']:wall?['#92978a','#858b80','#a2a094','#7e887f']:['#939487','#a5a294','#828a80','#a29d89','#b0aa99'];
    for(let row=0;row<s/h;row++)for(let col=0;col<Math.round(s/w);col++){
      const x=col*w+(row%2)*w/2,y=row*h,c=colors[Math.floor(rng()*colors.length)];
      const details=Array.from({length:12},(_,j)=>({x:5+rng()*(w-10),y:5+rng()*(h-10),w:2+rng()*5,h:1+rng()*3,c:j%2?'#ffffff10':'#23352d18'}));
      wrapped(x,y,(a,b)=>{ctx.fillStyle=c;ctx.fillRect(a+2,b+2,w-4,h-4);
        ctx.fillStyle='#ffffff24';ctx.fillRect(a+3,b+3,w-6,2);ctx.fillRect(a+3,b+4,2,h-8);
        ctx.fillStyle='#15232235';ctx.fillRect(a+4,b+h-5,w-8,3);
        for(const d of details){ctx.fillStyle=d.c;ctx.fillRect(a+d.x,b+d.y,d.w,d.h);}
      });
    }
  }else if(kind==='grass'||kind==='trail'){
    const grass=kind==='grass';const colors=grass?['#29432c65','#a9ae594a','#37553377','#81984c60']:['#634c3360','#c1a47755','#79583c55','#b49a6850'];
    for(let i=0;i<140;i++)patch(rng()*s,rng()*s,8+rng()*34,colors[i%4]);
    for(let i=0;i<7600;i++){const x=rng()*s,y=rng()*s,l=1+rng()*5;stroke(x,y,grass?(rng()-.5)*5:l,grass?-l:(rng()-.5)*2,colors[i%4],.7+rng());}
    if(!grass)for(let i=0;i<1250;i++){const x=rng()*s,y=rng()*s,r=.5+rng()*1.8;wrapped(x,y,(a,b)=>{ctx.fillStyle=i%3?'#4c463b48':'#d7c6a557';ctx.beginPath();ctx.ellipse(a,b,r,r*.65,0,0,Math.PI*2);ctx.fill();});}
    if(grass){for(let i=0;i<95;i++)patch(rng()*s,rng()*s,5+rng()*17,['#423c2c50','#b8a96745','#293c284c','#73884260'][i%4]);
      for(let i=0;i<2000;i++){const x=rng()*s,y=rng()*s,l=1+rng()*3;stroke(x,y,(rng()-.5)*4,-l,i%3?'#b9bf7540':'#243c2660',.6+rng()*.5);}}
    if(grass)for(let i=0;i<90;i++){const x=rng()*s,y=rng()*s;stroke(x,y,-2,-5,'#c0c18a65',1);stroke(x,y,3,-4,'#a4b67c90',1);}
  }else if(kind==='water'){
    for(let i=0;i<110;i++)patch(rng()*s,rng()*s,15+rng()*60,['#1d4b6260','#75a9a555','#234d5966'][i%3]);
    for(let i=0;i<180;i++)stroke(rng()*s,rng()*s,8+rng()*35,0,i%3?'#a2c7c34d':'#d3e2d875',.6+rng());
  }else{
    for(let i=0;i<120;i++)patch(rng()*s,rng()*s,10+rng()*45,['#77766330','#ffffff30','#afa68c50'][i%3]);
    for(let i=0;i<1800;i++){ctx.fillStyle=i%2?'#ffffff15':'#5e584020';ctx.fillRect(rng()*s,rng()*s,1+rng()*3,1+rng()*2);}
  }
  return canvas;
}

// Original bark surface: longitudinal grain and narrow highlights.
// Edge wrapping follows the same 512px contract as the established materials.
export function paintBark():HTMLCanvasElement {
  const canvas=document.createElement('canvas');canvas.width=canvas.height=SURFACE_SIZE;
  const ctx=canvas.getContext('2d');if(!ctx)throw new Error('Canvas 2D unavailable');
  const s=SURFACE_SIZE,rng=sceneryRandom(5412026);ctx.fillStyle='#796048';ctx.fillRect(0,0,s,s);
  for(let i=0;i<100;i++){
    const x=rng()*s,w=1+rng()*5,phase=rng()*Math.PI*2,amplitude=1+rng()*6;
    const color=['#3f302c70','#ac876055','#544031a0','#d2b08440'][i%4];
    for(const dx of [-s,0,s]){ctx.beginPath();ctx.strokeStyle=color;ctx.lineWidth=w;for(let y=0;y<=s;y+=8){const px=x+dx+Math.sin(y/s*Math.PI*4+phase)*amplitude+Math.sin(y/s*Math.PI*10+phase)*1.2;if(y===0)ctx.moveTo(px,y);else ctx.lineTo(px,y);}ctx.stroke();}
  }
  for(let i=0;i<1400;i++){const x=rng()*s,y=rng()*s;ctx.fillStyle=i%2?'#dac09925':'#31251e30';ctx.fillRect(x,y,1+rng()*2,2+rng()*9);}
  return canvas;
}

// Hand-painted leaf speckles, shared by every canopy lobe.
export function paintCanopy():HTMLCanvasElement {
  const canvas=document.createElement('canvas');canvas.width=canvas.height=256;
  const ctx=canvas.getContext('2d');if(!ctx)throw new Error('Canvas 2D unavailable');
  const rng=sceneryRandom(59382);ctx.fillStyle='#a1b18b';ctx.fillRect(0,0,256,256);
  for(let i=0;i<3400;i++){const x=rng()*256,y=rng()*256,r=1+rng()*3.2,a=rng()*Math.PI,c=['#c9d6a5','#82976c','#62774e','#b3c18c'][i%4];
    ctx.fillStyle=c;for(const dx of [-256,0,256])for(const dy of [-256,0,256]){if(x+dx<-8||x+dx>264||y+dy<-8||y+dy>264)continue;ctx.beginPath();ctx.ellipse(x+dx,y+dy,r,r*.48,a,0,Math.PI*2);ctx.fill();}}
  return canvas;
}
