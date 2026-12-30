import type { MapDef } from '../../../sim/types';
import { allOf, type Country, goingOver, type Land, type Shades } from '../jungle/land';
import type { Rgb } from '../jungle/painting';
import { passLand } from '../pass/land';
import { ashSights, edgeSights, openSights } from './sights';

/** Grey ash on black rock, with cracks in it that glow. */
export const ashLand: Land = {
  grass: [
    [104, 88, 88],
    [128, 110, 106],
    [156, 138, 128],
  ],
  wild: [
    [70, 58, 64],
    [90, 76, 78],
    [112, 96, 94],
  ],
  blades: [
    [84, 70, 72],
    [142, 122, 114],
    [182, 160, 144],
  ],
  wildBlades: [
    [54, 45, 51],
    [100, 85, 85],
    [136, 117, 110],
  ],
  dirt: [
    [190, 142, 116],
    [140, 98, 84],
  ],
  roadEdge: [90, 66, 62],
  plain: [90, 76, 78],
  bare: {
    colors: [
      [58, 48, 54],
      [76, 62, 66],
    ],
    from: 0.46,
    to: 0.58,
    near: 0.3,
    wild: 0.85,
  },
  cracks: { dark: [46, 35, 40], glow: [255, 112, 30] },
  // Ash that has settled.
  moss: 0xc4b9b2,
  water: {
    deep: [58, 82, 92],
    shallow: [98, 122, 126],
    pale: [142, 160, 158],
    foam: [206, 204, 196],
    beach: [92, 76, 76],
    far: [74, 98, 106],
  },
  shade: [26, 18, 22],
  sun: 1,
  tufts: [0x7c6c62, 0x988578, 0xb09c8c],
  pebbles: [0x4b4350, 0x5d5560, 0x39333f, 0x847b86],
  litter: { fern: 0, leaf: 0 },
  flora: {
    trees: ['burntTree', 'burntTree', 'burntTree', 'ashPine', 'basalt', 'basalt'],
    low: [
      ...(['obsidian', 'obsidian', 'basalt', 'basalt', 'vent'] as const),
      ...(['greyGrass', 'greyGrass', 'greyGrass'] as const),
    ],
    groves: 0.5,
    entrance: 'burntTree',
    reeds: false,
    lilies: false,
  },
  details: { tuft: 2.2, pebble: 3.2, twig: 0.25, bone: 0.1 },
  sights: ashSights,
};

export const theAshlands = allOf(ashLand);

/** A forest that burned: black trunks close together, and neither cliffs nor columns of stone among them. */
export const burntPinesLand: Land = {
  ...ashLand,
  flora: {
    ...ashLand.flora,
    trees: ['burntTree', 'burntTree', 'ashPine', 'ashPine'],
    low: ['obsidian', 'greyGrass', 'greyGrass', 'greyGrass'],
    groves: 1,
  },
  sights: openSights,
};

/** Open ground with little on it but small vents, side by side. */
export const smokingLand: Land = {
  ...ashLand,
  flora: {
    ...ashLand.flora,
    trees: ['burntTree', 'basalt'],
    low: ['vent', 'vent', 'vent', 'vent', 'obsidian', 'greyGrass'],
    groves: 0.25,
  },
};
export const theSmokingField = allOf(smokingLand);

/** Fields of black glass, with hardly a tree. */
export const glassLand: Land = {
  ...ashLand,
  flora: {
    ...ashLand.flora,
    trees: ['burntTree', 'basalt', 'basalt'],
    low: ['obsidian', 'obsidian', 'obsidian', 'obsidian', 'obsidian', 'greyGrass'],
    groves: 0.3,
  },
};
export const theGlassLand = allOf(glassLand);

/** How bright each colour is at night: less red and green, and more of the blue. */
const NIGHT = [0.66, 0.68, 0.86] as const;
const atNight = ([red, green, blue]: Rgb): Rgb => [
  Math.round(red * NIGHT[0]),
  Math.round(green * NIGHT[1]),
  Math.round(blue * NIGHT[2]),
];
const allAtNight = ([dark, middle, light]: Shades): Shades => [
  atNight(dark),
  atNight(middle),
  atNight(light),
];

/** Ash at night. What glows is as bright as by day. */
export const emberLand: Land = {
  ...ashLand,
  grass: allAtNight(ashLand.grass),
  wild: allAtNight(ashLand.wild),
  blades: allAtNight(ashLand.blades),
  wildBlades: allAtNight(ashLand.wildBlades),
  dirt: [atNight(ashLand.dirt[0]), atNight(ashLand.dirt[1])],
  roadEdge: atNight(ashLand.roadEdge),
  plain: atNight(ashLand.plain),
  sun: 0,
  tufts: [0x54504e, 0x68605e, 0x7a7270],
  flora: {
    ...ashLand.flora,
    trees: ['burntTree', 'burntTree', 'basalt'],
    low: ['vent', 'vent', 'vent', 'obsidian', 'basalt', 'greyGrass'],
    groves: 0.6,
  },
};
export const theEmberLand = allOf(emberLand);

/** At the edge of the crater the cracks shine blue: the first sign of what is below. */
export const edgeLand: Land = {
  ...ashLand,
  cracks: { dark: [38, 34, 48], glow: [84, 206, 246], near: 0.9 },
  flora: {
    ...ashLand.flora,
    trees: ['burntTree', 'basalt', 'basalt'],
    low: ['obsidian', 'obsidian', 'basalt', 'basalt', 'greyGrass'],
    groves: 0.35,
  },
  sights: edgeSights,
};
export const theEdge = allOf(edgeLand);

/** Snow at the start of the road, and ash at its end. */
export const blackSnow = (map: MapDef): Country => goingOver(passLand, ashLand, map);

/** On the map of levels lava runs where other worlds have water. */
export const lavaLand: Land = {
  ...ashLand,
  water: {
    deep: [255, 150, 48],
    shallow: [240, 92, 26],
    pale: [255, 204, 84],
    foam: [90, 53, 48],
    beach: [58, 48, 55],
    far: [232, 69, 15],
  },
};

export const theBurntPines = allOf(burntPinesLand);
