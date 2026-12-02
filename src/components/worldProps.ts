import type {ResourceKind} from '../game/inventory.ts';
import type {CityNpc} from '../game/world.ts';
import {sceneryRandom} from './worldScenery.ts';
// Local-space static art; no movement, interaction or save state.
export type PropShape='box'|'cylinder'|'stone'|'gem'|'leaf';
export type PropPart={shape:PropShape;color:number;x:number;y:number;z:number;sx:number;sy:number;sz:number;rx?:number;ry?:number;rz?:number;emissive?:boolean};
const p=(shape:PropShape,color:number,x:number,y:number,z:number,sx:number,sy:number,sz:number,rotation:Pick<PropPart,'rx'|'ry'|'rz'|'emissive'>={}):PropPart=>({shape,color,x,y,z,sx,sy,sz,...rotation});
const bark=0x674934,cut=0xd4a36e,iron=0x505a5e,brass=0xb69a65;
export function resourceArt(kind:ResourceKind):PropPart[]{
 const out:PropPart[]=[];
 if(kind==='prismChip'||kind==='veinOre'){
  const color=kind==='prismChip'?0x6feee4:0x778fcb;
  out.push(p('stone',0x495367,0,.28,0,.57,.41,.52));
  for(let i=0;i<6;i++){const a=i*2.39;out.push(p('gem',color,Math.cos(a)*.32,.45+(i%3)*.11,Math.sin(a)*.28,.10,.37+(i%3)*.1,.12,{rz:.18*Math.cos(a),ry:a,emissive:kind==='prismChip'}));}
 }else if(kind==='echoReed'){
  for(let i=0;i<6;i++){const x=(i-2.5)*.105,h=.56+(i%3)*.14;out.push(p('cylinder',0x70906a,x,h/2,0,.025,h,.025,{rz:.12*Math.sign(x)}),p('leaf',0xa9d387,x,.44,.04,.09,.45,.055,{rz:-.36}),p('gem',0xccdac9,x,h,0,.057,.19,.054));}
 }else if(kind==='wood'){
  for(let i=0;i<3;i++){const x=(i-1)*.29,y=.15+(i===1?.15:0),len=.92-i*.08;
   out.push(p('cylinder',bark,x,y,0,.27,len,.27,{rx:Math.PI/2}),p('cylinder',cut,x,y,len/2+.008,.218,.022,.218,{rx:Math.PI/2}),p('cylinder',0x97683e,x,y,len/2+.024,.105,.012,.105,{rx:Math.PI/2}));
   for(let j=0;j<3;j++)out.push(p('box',0x9b7953,x-.08+j*.08,y+.126,0,.024,.024,len*.74));
  }
  out.push(p('cylinder',bark,-.28,.37,-.14,.105,.35,.105,{rz:-.8,rx:.6}));
 }else if(kind==='ore'){
  out.push(p('stone',0x626c70,0,.26,0,.59,.39,.51,{ry:.4}),p('stone',0x8c9290,-.29,.24,.18,.3,.24,.29));
  for(let i=0;i<5;i++){const a=i*2.4;out.push(p('gem',i%2?0xc88c5b:0xe5b078,Math.cos(a)*.31,.43+(i%3)*.09,Math.sin(a)*.25,.13,.23,.12,{rz:Math.cos(a)*.5,ry:a}));}
  out.push(p('box',0xb0784b,0,.63,.12,.46,.035,.075,{rz:-.13,ry:.4}));
 }else if(kind==='herb'){
  for(let i=0;i<7;i++){const a=i*2.399,r=.12+(i%3)*.075,x=Math.cos(a)*r,z=Math.sin(a)*r,h=.40+(i%3)*.09;
   out.push(p('leaf',i%2?0x7fbd82:0x3e845d,x,.25,z,.14,h,.055,{ry:-a,rz:-.47}),p('cylinder',0x609c6b,x,h/2+.03,z,.025,h,.025));
   if(i%2===0){for(let j=0;j<5;j++){const b=j*2*Math.PI/5;out.push(p('stone',0xcde3f0,x+Math.cos(b)*.075,h+.04,z+Math.sin(b)*.075,.065,.032,.065));}out.push(p('gem',0xd8f4af,x,h+.09,z,.048,.055,.048,{emissive:true}));}
  }
 }else if(kind==='silver'){
  out.push(p('box',bark,0,.23,0,.95,.46,.66),p('box',0x9c7651,0,.49,0,1,.09,.70));
  for(const x of [-.36,.36])out.push(p('box',iron,x,.25,.34,.09,.5,.035),p('box',iron,x,.54,0,.09,.04,.71));
  out.push(p('box',brass,0,.35,.355,.16,.19,.045));
  for(let i=0;i<3;i++)out.push(p('box',i%2?0xc7d9e4:0x9fb9cc,(i-1)*.21,.58,.02,.19,.085,.36,{ry:.15-i*.12}));
 }else{
  out.push(p('stone',0x53546d,0,.22,0,.58,.3,.5),p('stone',0x827a90,-.27,.24,.2,.29,.25,.23,{ry:.6}));
  for(let i=0;i<3;i++)out.push(p('gem',i===1?0xd1b4ff:0x9172c9,(i-1)*.29,.49+(i===1?.18:0),.08,.14,.31,.14,{rz:(i-1)*.42,emissive:true}));
  out.push(p('box',0xc4a4ff,0,.36,.48,.28,.055,.025,{emissive:true}),p('box',0xc4a4ff,0,.36,.49,.055,.22,.025,{emissive:true,rz:.6}));
 }
 return out;
}
// Static fittings in local +Z facade; entrance kept open, no new colliders.
export function facadeProps(role:CityNpc['id'],moon:boolean):PropPart[]{
 const out:PropPart[]=[],wood=moon?0x65505c:0x795439,cloth=moon?0x677ab0:0x427c78;
 const shelf=(x:number)=>out.push(p('box',wood,x,1.06,2.4,.76,.11,.33),p('box',wood,x-.25,.54,2.35,.09,1.02,.14),p('box',wood,x+.25,.54,2.35,.09,1.02,.14));
 const barrel=(x:number)=>{out.push(p('cylinder',wood,x,.42,2.42,.48,.82,.48));for(const y of [.17,.67])out.push(p('cylinder',iron,x,y,2.42,.51,.065,.51));out.push(p('cylinder',cut,x,.84,2.42,.43,.04,.43));};
 const crate=(x:number)=>{out.push(p('box',wood,x,.26,2.42,.50,.52,.42));for(const y of [.09,.43])out.push(p('box',cut,x,y,2.64,.48,.07,.035));out.push(p('box',cut,x,.26,2.64,.06,.51,.035,{rz:.65}));};
 if(role==='merchant'){shelf(-1.35);crate(1.35);for(let i=0;i<3;i++)out.push(p('cylinder',[0xa87550,0x789e92,0xb6a883][i],-1.58+i*.23,1.23,2.43,.16,.24,.16));out.push(p('box',cloth,-1.35,1.46,2.4,.76,.08,.39));}
 else if(role==='inn'){barrel(-1.35);out.push(p('box',wood,1.35,.46,2.4,.78,.12,.37));for(const x of [1.08,1.62])out.push(p('box',wood,x,.22,2.4,.1,.44,.22));}
 else if(role==='smith'){crate(-1.35);shelf(1.35);for(let i=0;i<3;i++)out.push(p('box',iron,1.12+i*.22,1.16,2.42,.16,.09,.23));}
 else {const c=role==='guild'?cloth:0x857eaa;for(const x of [-1.60,1.60])out.push(p('box',c,x,2.95,2.29,.44,.66,.035),p('box',brass,x,3.28,2.32,.50,.065,.055),p('gem',brass,x,2.96,2.33,.11,.16,.035));if(role==='mentor'){shelf(-1.35);for(let i=0;i<3;i++)out.push(p('box',[cloth,0xb38b5c,0x758b91][i],-1.58+i*.22,1.19,2.42,.15,.19,.22));}}
 return out;
}
export function rockDetails(radius:number,seed:number):PropPart[]{
 const rng=sceneryRandom(seed),out:PropPart[]=[];
 for(let i=0;i<4;i++){const a=rng()*Math.PI*2,r=(.39+rng()*.16)*radius,k=(.10+rng()*.08)*radius;out.push(p('stone',i%2?0x9caa97:0x536c5b,Math.cos(a)*r,k*.60,Math.sin(a)*r,k,k*.65,k*.9,{ry:a}));}return out;
}
export function treeRoots(radius:number,seed:number):PropPart[]{
 const rng=sceneryRandom(seed),out:PropPart[]=[];
 for(let i=0;i<5;i++){const a=i*Math.PI*2/5+rng()*.35;out.push(p('stone',i%2?0x69513c:0x786044,Math.cos(a)*radius*.37,.10,Math.sin(a)*radius*.37,.37*radius,.14,.16*radius,{ry:-a}));}return out;
}
export function ruinDetails(height:number):PropPart[]{
 const out:PropPart[]=[];for(const y of [.42,height*.42,height*.83])out.push(p('cylinder',0x9b9d82,0,y,0,1.65,.12,1.65));
 for(let i=0;i<7;i++){const a=i*2*Math.PI/7;out.push(p('box',0xa3b5a1,Math.sin(a)*.73,height*.78,Math.cos(a)*.73,.13,.19,.065,{ry:a}),p('box',0x879e8d,Math.sin(a)*.73,height*.27,Math.cos(a)*.73,.19,.07,.065,{ry:a}));}return out;
}
