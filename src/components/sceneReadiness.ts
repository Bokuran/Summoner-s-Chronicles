import {isTower,floorNumber,type Zone} from '../game/world.ts';
// No timer can reveal an unfinished world. Native engine timeout is a fallback,
// not a bypass for textures or the first frame.
export function createSceneReadiness(){
 let built=false,pending=false,engines=false,rendered=false,closed=false;
 return {
  assetsPending(){if(!closed)pending=true;},assetsSettled(){if(!closed)pending=false;},
  enginesSettled(){if(!closed)engines=true;},sceneBuilt(){if(!closed)built=true;},
  canRender(){return !closed&&built&&!pending&&engines;},
  frameRendered(){if(!closed&&built&&!pending&&engines)rendered=true;},
  get ready(){return !closed&&rendered;},close(){closed=true;},
 };
}
export function locationLoadingTitle(zone:Zone):string{
 if(isTower(zone))return `Башня · этаж ${floorNumber(zone)}`;
 return ({city:'Рассветная гавань',city2:'Лунный берег',clearing:'Поляна пробуждения',forest:'Шепчущий лес',valley:'Кристальная долина',grove:'Златолесье',ridge:'Сумеречный кряж'} as Partial<Record<Zone,string>>)[zone]??'Путешествие';
}
