/// <reference types="vite/client" />
import type { GearId } from "../game/equipment.ts";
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
const ASSETS:Readonly<Record<GearId,string>>=Object.freeze({facetTalon,echoLamellar,lensPrism,claws,fang,hammer,runeblade,armor,mail,runeguard,crystal,prism,starcore,charm,pendant,oathring});
export function gearArt(id:GearId):string {return ASSETS[id];}
