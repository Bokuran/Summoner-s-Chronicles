import type { BeastId } from './battle.ts';
export type ArtPoint = readonly [
    number,
    number
];
// Equipment anchors: head, body, forefoot, hindfoot, neck. Floating creatures wear equipment on their core/fins.
const anchors: Record<BeastId, readonly [
    ArtPoint,
    ArtPoint,
    ArtPoint,
    ArtPoint,
    ArtPoint
]> = { veilram: [[76, 79], [154, 140], [109, 206], [196, 206], [107, 117]], glintnewt: [[68, 142], [144, 158], [94, 196], [204, 201], [102, 146]], chimeowl: [[93, 100], [150, 150], [119, 207], [176, 207], [114, 122]], faultmole: [[67, 129], [145, 147], [93, 204], [194, 202], [101, 141]], aqua: [[92, 101], [174, 155], [113, 208], [206, 208], [126, 140]], moss: [[90, 98], [170, 155], [113, 207], [207, 207], [121, 139]], ember: [[83, 96], [170, 145], [111, 209], [211, 209], [117, 136]], wisp: [[142, 72], [150, 143], [92, 165], [207, 165], [150, 110]], sentinel: [[116, 80], [153, 131], [82, 194], [214, 194], [143, 101]], spark: [[82, 125], [168, 166], [110, 208], [211, 208], [112, 153]], stone: [[86, 111], [171, 155], [108, 211], [211, 211], [118, 146]], gale: [[85, 91], [172, 146], [110, 205], [209, 205], [121, 130]], fern: [[113, 90], [161, 140], [106, 211], [199, 211], [128, 113]], moon: [[76, 90], [167, 142], [110, 209], [207, 209], [112, 132]], obsidian: [[112, 77], [151, 132], [112, 211], [192, 211], [151, 103]], storm: [[92, 67], [172, 162], [108, 194], [208, 194], [118, 104]], frost: [[88, 91], [174, 148], [109, 211], [213, 211], [118, 131]], glacier: [[82, 78], [170, 150], [108, 207], [204, 207], [119, 116]], cinder: [[77, 152], [162, 176], [105, 211], [202, 211], [108, 163]], thorn: [[85, 83], [175, 142], [111, 213], [211, 213], [118, 126]], ray: [[83, 126], [157, 149], [101, 169], [214, 170], [113, 140]], tide: [[66, 153], [165, 143], [108, 207], [212, 207], [105, 156]], phoenix: [[85, 91], [155, 139], [120, 200], [187, 200], [109, 115]], quartz: [[70, 105], [165, 148], [109, 210], [210, 210], [105, 143]], harpy: [[98, 72], [156, 141], [116, 202], [181, 202], [126, 110]], scarab: [[69, 119], [161, 146], [101, 198], [218, 198], [110, 142]], leviathan: [[67, 120], [162, 152], [110, 180], [209, 180], [103, 145]], eclipse: [[80, 88], [168, 152], [110, 211], [212, 211], [112, 128]], iron: [[123, 80], [151, 140], [110, 211], [191, 211], [140, 110]], aether: [[99, 76], [168, 146], [108, 205], [214, 205], [125, 122]], basalt: [[80, 98], [172, 153], [110, 211], [205, 211], [116, 136]] };
// SVG viewBox is 300 × 240. Keep torso armor, head crystal and side weapon distinct.
export function gearVisualAnchors(species: BeastId) {
    const [head, body, front, back, neck] = anchors[species];
    const weapon: ArtPoint = [body[0] + 55, body[1]];
    // On upright/floating beasts the old neck point could lie over the central breastplate.
    // Move the accessory to the near shoulder while keeping it on the creature.
    const accessory: ArtPoint = Math.abs(neck[0] - body[0]) < 35 && neck[1] + 32 > body[1] - 30
        ? [body[0] - 49, neck[1]] : neck;
    return { head, body, front, back, accessory, weapon };
}
