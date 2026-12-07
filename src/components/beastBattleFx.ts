import type {Action, BeastId} from '../game/battle.ts';
import {MOVES} from '../game/tactics.ts';

export type FxMotif = 'wave'|'leaf'|'flame'|'rune'|'crystal'|'bolt'|'stone'|'wind'|'vine'|'moon'|'ice'|'snow'|'lava'|'shadow'|'metal'|'sun'|'claw'|'horn'|'fang'|'feather'|'void';
type Delivery = 'contact'|'projectile'|'target'|'beam'|'aura';
type MoveFx = readonly [FxMotif, Delivery];
type BeastFx = {light:string;glow:string;attack:FxMotif;skill:MoveFx;heavy:MoveFx;ward:MoveFx};

export const BEAST_BATTLE_FX:Readonly<Record<BeastId,BeastFx>>={
 reedserpent:{light:'#c2fcff',glow:'#237eaf',attack:'feather',skill:['wave','projectile'],heavy:['feather','target'],ward:['leaf','aura']},
 ashowl:{light:'#ffdac1',glow:'#a84e37',attack:'feather',skill:['flame','projectile'],heavy:['feather','target'],ward:['flame','aura']},
 auroraowl:{light:'#bfffe8',glow:'#4eac92',attack:'feather',skill:['wind','projectile'],heavy:['feather','target'],ward:['wind','aura']},
 mistowl:{light:'#d7fff1',glow:'#519b9d',attack:'feather',skill:['wind','projectile'],heavy:['feather','target'],ward:['wind','aura']},
 sunjackal:{light:'#fff0a1',glow:'#d99742',attack:'claw',skill:['flame','contact'],heavy:['fang','contact'],ward:['sun','aura']},
 stormlynx:{light:'#e6dcff',glow:'#7255df',attack:'claw',skill:['bolt','contact'],heavy:['bolt','contact'],ward:['bolt','aura']},
 runelynx:{light:'#eddfb6',glow:'#9c7951',attack:'claw',skill:['rune','contact'],heavy:['stone','contact'],ward:['rune','aura']},
 amberlynx:{light:'#ffe3a2',glow:'#ed8629',attack:'claw',skill:['flame','contact'],heavy:['fang','contact'],ward:['sun','aura']},
 mossstag:{light:'#d1ffa9',glow:'#43935a',attack:'stone',skill:['vine','contact'],heavy:['stone','target'],ward:['leaf','aura']},
 frostgolem:{light:'#d0f0ff',glow:'#4a9bd2',attack:'stone',skill:['ice','contact'],heavy:['ice','target'],ward:['crystal','aura']},
 stargolem:{light:'#e5ceff',glow:'#7865db',attack:'stone',skill:['crystal','contact'],heavy:['stone','target'],ward:['crystal','aura']},
 dawnstag:{light:'#fff2bd',glow:'#42bfa8',attack:'horn',skill:['sun','projectile'],heavy:['vine','target'],ward:['sun','aura']},
 veilram:{light:'#dbefa8',glow:'#567e58',attack:'horn',skill:['vine','contact'],heavy:['leaf','target'],ward:['vine','aura']},
 glintnewt:{light:'#a1ffef',glow:'#3582a3',attack:'wave',skill:['crystal','projectile'],heavy:['wave','beam'],ward:['wave','projectile']},
 chimeowl:{light:'#f7caff',glow:'#8464b8',attack:'feather',skill:['bolt','beam'],heavy:['rune','target'],ward:['bolt','aura']},
 faultmole:{light:'#c8c5ff',glow:'#5966b2',attack:'claw',skill:['fang','contact'],heavy:['stone','target'],ward:['crystal','aura']},
 aqua:      {light:'#abf4ff',glow:'#278adb',attack:'wave',skill:['wave','projectile'],heavy:['wave','target'],ward:['wave','projectile']},
 moss:      {light:'#d4f998',glow:'#43944b',attack:'leaf',skill:['leaf','projectile'],heavy:['vine','target'],ward:['leaf','aura']},
 ember:     {light:'#ffc070',glow:'#fa4c35',attack:'claw',skill:['fang','contact'],heavy:['flame','target'],ward:['flame','projectile']},
 wisp:      {light:'#e2b6ff',glow:'#8859ee',attack:'rune',skill:['rune','target'],heavy:['rune','target'],ward:['rune','projectile']},
 sentinel:  {light:'#aefff1',glow:'#398eb7',attack:'crystal',skill:['crystal','beam'],heavy:['crystal','target'],ward:['crystal','aura']},
 spark:     {light:'#fff99b',glow:'#f1ab32',attack:'bolt',skill:['bolt','beam'],heavy:['bolt','target'],ward:['bolt','aura']},
 stone:     {light:'#ffd18d',glow:'#b76c38',attack:'stone',skill:['stone','contact'],heavy:['stone','target'],ward:['stone','aura']},
 gale:      {light:'#d7f5ff',glow:'#6dabc9',attack:'wind',skill:['wind','projectile'],heavy:['wind','target'],ward:['wind','projectile']},
 fern:      {light:'#d8ffbe',glow:'#33734e',attack:'vine',skill:['vine','target'],heavy:['vine','target'],ward:['leaf','aura']},
 moon:      {light:'#cbd7ff',glow:'#7d6ee9',attack:'claw',skill:['fang','contact'],heavy:['moon','projectile'],ward:['moon','aura']},
 obsidian:  {light:'#f6b4e8',glow:'#583468',attack:'crystal',skill:['crystal','projectile'],heavy:['crystal','target'],ward:['shadow','aura']},
 storm:     {light:'#e0bdff',glow:'#7658e2',attack:'bolt',skill:['bolt','beam'],heavy:['bolt','target'],ward:['bolt','projectile']},
 frost:     {light:'#b4eaff',glow:'#508be2',attack:'claw',skill:['claw','contact'],heavy:['ice','target'],ward:['snow','projectile']},
 glacier:   {light:'#deeeff',glow:'#619bce',attack:'ice',skill:['snow','projectile'],heavy:['snow','target'],ward:['ice','aura']},
 cinder:    {light:'#ffd38b',glow:'#c53c2d',attack:'lava',skill:['lava','projectile'],heavy:['lava','target'],ward:['flame','aura']},
 thorn:     {light:'#cdefa9',glow:'#788832',attack:'horn',skill:['vine','contact'],heavy:['horn','contact'],ward:['vine','aura']},
 ray:       {light:'#fff7c8',glow:'#7b85bf',attack:'feather',skill:['bolt','projectile'],heavy:['rune','beam'],ward:['bolt','projectile']},
 tide:      {light:'#aaffed',glow:'#2b8d7e',attack:'wave',skill:['wave','contact'],heavy:['wave','target'],ward:['wave','aura']},
 phoenix:   {light:'#fff2a0',glow:'#ed6741',attack:'feather',skill:['flame','projectile'],heavy:['feather','projectile'],ward:['sun','aura']},
 quartz:    {light:'#ffe8ec',glow:'#bd718e',attack:'crystal',skill:['crystal','contact'],heavy:['crystal','target'],ward:['crystal','aura']},
 harpy:     {light:'#d6f1ff',glow:'#627da9',attack:'claw',skill:['claw','contact'],heavy:['wind','target'],ward:['feather','projectile']},
 scarab:    {light:'#ffe591',glow:'#ba852c',attack:'horn',skill:['horn','contact'],heavy:['bolt','beam'],ward:['bolt','aura']},
 leviathan: {light:'#97dafa',glow:'#3460af',attack:'fang',skill:['wave','target'],heavy:['void','target'],ward:['void','aura']},
 eclipse:   {light:'#d9b6fb',glow:'#7544ae',attack:'shadow',skill:['claw','contact'],heavy:['shadow','target'],ward:['shadow','aura']},
 iron:      {light:'#ffd2a3',glow:'#ad795b',attack:'metal',skill:['horn','contact'],heavy:['metal','contact'],ward:['metal','aura']},
 aether:    {light:'#fdf0b7',glow:'#5979ce',attack:'rune',skill:['rune','beam'],heavy:['void','target'],ward:['rune','aura']},
 basalt:    {light:'#ffc2b5',glow:'#9b5259',attack:'stone',skill:['fang','contact'],heavy:['stone','target'],ward:['stone','aura']},
};

const TRIAL_BATTLE_FX:Readonly<Record<string,BeastFx>>={
 'elite-grove':{light:'#fff0a1',glow:'#d99742',attack:'claw',skill:['bolt','contact'],heavy:['bolt','contact'],ward:['bolt','aura']},
 'elite-ridge':{light:'#d0f0ff',glow:'#4a9bd2',attack:'stone',skill:['ice','contact'],heavy:['ice','target'],ward:['crystal','aura']},
 'star-crown':{light:'#ffe4b2',glow:'#7364e4',attack:'rune',skill:['void','target'],heavy:['crystal','target'],ward:['sun','aura']},
 'echo-cordis':{light:'#ffe3a2',glow:'#b67845',attack:'crystal',skill:['rune','beam'],heavy:['wind','target'],ward:['crystal','aura']},
 'echo-noctyl':{light:'#e6c9ff',glow:'#7958c2',attack:'void',skill:['ice','projectile'],heavy:['void','beam'],ward:['rune','aura']},
};
export function beastMoveFx(id:string,action:Action|'switch'|'skip',trial?:string){
 const profile=trial&&Object.hasOwn(TRIAL_BATTLE_FX,trial)?TRIAL_BATTLE_FX[trial]:
  Object.hasOwn(BEAST_BATTLE_FX,id)?BEAST_BATTLE_FX[id as BeastId]:undefined;
 if(!profile)return;
 if(action==='skip'||action==='switch'||action==='weapon')return;
 let [motif,delivery]=action==='attack'?[profile.attack,'contact'] as const:
  action==='guard'?[profile.ward[0],'aura'] as const:profile[action];
 if(action==='ward'&&!trial&&Object.hasOwn(MOVES,id)){
  const move=MOVES[id as BeastId].ward;
  delivery=move.power>0?(delivery==='aura'?'target':delivery):'aura';
 }
 return {motif,delivery,light:profile.light,glow:profile.glow};
}
