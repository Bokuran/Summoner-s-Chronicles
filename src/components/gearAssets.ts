/// <reference types="vite/client" />
import { gearBaseId, type RecipeId, type GearId } from "../game/equipment.ts";
// Inline so the same asset works inside a rasterized SVG texture.
import claws from "../assets/gear/claws.webp?inline";
import fang from "../assets/gear/fang.webp?inline";
import hammer from "../assets/gear/hammer.webp?inline";
import runeblade from "../assets/gear/runeblade.webp?inline";
import armor from "../assets/gear/armor.webp?inline";
import mail from "../assets/gear/mail.webp?inline";
import runeguard from "../assets/gear/runeguard.webp?inline";
import crystal from "../assets/gear/crystal.webp?inline";
import prism from "../assets/gear/prism.webp?inline";
import starcore from "../assets/gear/starcore.webp?inline";
import charm from "../assets/gear/charm.webp?inline";
import pendant from "../assets/gear/pendant.webp?inline";
import oathring from "../assets/gear/oathring.webp?inline";

import facetTalon from '../assets/gear/facetTalon.webp?inline';
import echoLamellar from '../assets/gear/echoLamellar.webp?inline';
import lensPrism from '../assets/gear/lensPrism.webp?inline';
import sunFocus from '../assets/gear/sunFocus.webp?inline';
import bastionPlate from '../assets/gear/bastionPlate.webp?inline';
import windSignet from '../assets/gear/windSignet.webp?inline';
import chorusSeal from '../assets/gear/chorusSeal.webp?inline';
import resonanceHeart from '../assets/gear/resonanceHeart.webp?inline';
const ASSETS:Readonly<Record<RecipeId,string>>=Object.freeze({chorusSeal,resonanceHeart,sunFocus,bastionPlate,windSignet,facetTalon,echoLamellar,lensPrism,claws,fang,hammer,runeblade,armor,mail,runeguard,crystal,prism,starcore,charm,pendant,oathring});
export function gearArt(id:GearId):string {return ASSETS[gearBaseId(id)];}
