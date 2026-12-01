import {ITEMS,type Bag,type ItemId} from '../game/inventory.ts';
import {RECIPES,gearName,gearRarity,GEAR_RARITIES,gearStats,canCraft,gearUpgradeCost,canUpgrade,MAX_GEAR_UPGRADE,type GearId} from '../game/equipment.ts';
export const matchesName=(name:string,query:string)=>name.toLocaleLowerCase('ru').replace(/ё/g,'е').includes(query.trim().toLocaleLowerCase('ru').replace(/ё/g,'е'));
export type ItemSort='default'|'name'|'count'|'rarity';
export type ItemCategory='all'|'Материалы'|'Трофеи'|'Расходники'|'Снаряжение';
export type InventoryEntry={id:ItemId|'potion'|GearId;category:Exclude<ItemCategory,'all'>;name:string;count:number;rarity:number};
export function inventoryEntries(bag:Bag,potions:number):InventoryEntry[]{return [
 ...(Object.keys(ITEMS) as ItemId[]).map(id=>({id,category:ITEMS[id].category,name:ITEMS[id].name,count:bag.items[id]??0,rarity:-1})),
 {id:'potion',category:'Расходники',name:'Лечебное зелье',count:potions,rarity:-1},
 ...bag.crafted.map(id=>({id,category:'Снаряжение' as const,name:gearName(id,bag.gearUpgrades),count:1,rarity:GEAR_RARITIES.indexOf(gearRarity(id,bag.gearUpgrades))}))];}
export function filterInventory(entries:readonly InventoryEntry[],category:ItemCategory,query:string,ownedOnly:boolean,sort:ItemSort){const list=entries.filter(e=>(category==='all'||e.category===category)&&matchesName(e.name,query)&&(!ownedOnly||e.count>0));return list.sort((a,b)=>sort==='name'?a.name.localeCompare(b.name,'ru'):sort==='count'?b.count-a.count||a.name.localeCompare(b.name,'ru'):sort==='rarity'?b.rarity-a.rarity||a.name.localeCompare(b.name,'ru'):0);}
export function materialUses(id:ItemId,bag:Bag){return (Object.keys(RECIPES) as GearId[]).filter(key=>!bag.crafted.includes(key)&&Object.hasOwn(RECIPES[key].cost,id)||bag.crafted.includes(key)&&(bag.gearUpgrades?.[key]??0)<MAX_GEAR_UPGRADE&&Object.hasOwn(gearUpgradeCost(key,(bag.gearUpgrades?.[key]??0)+1),id));}
export type RecipeFilter='all'|'ready'|'missing'|'crafted';
export function filterRecipes(ids:readonly GearId[],bag:Bag,query:string,filter:RecipeFilter,sort:'default'|'name'|'rarity'|'power'){return ids.filter(id=>matchesName(gearName(id,bag.gearUpgrades),query)&&(filter==='all'||filter==='ready'&&canCraft(bag,id)||filter==='missing'&&!bag.crafted.includes(id)&&!canCraft(bag,id)||filter==='crafted'&&bag.crafted.includes(id))).sort((a,b)=>sort==='name'?gearName(a,bag.gearUpgrades).localeCompare(gearName(b,bag.gearUpgrades),'ru'):sort==='rarity'?GEAR_RARITIES.indexOf(gearRarity(b,bag.gearUpgrades))-GEAR_RARITIES.indexOf(gearRarity(a,bag.gearUpgrades)):sort==='power'?gearStats(b,bag.gearUpgrades).attack+gearStats(b,bag.gearUpgrades).defense-gearStats(a,bag.gearUpgrades).attack-gearStats(a,bag.gearUpgrades).defense:0);}
export function recipeAvailability(bag:Bag,id:GearId){return bag.crafted.includes(id)?canUpgrade(bag,id)?'Можно улучшить':'Изготовлено':canCraft(bag,id)?'Можно выковать':'Не хватает материалов';}
