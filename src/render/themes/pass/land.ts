import type { MapDef } from '../../../sim/types';
import { highlandLand } from '../highlands/land';
import { allOf, type Country, goingOver, type Land } from '../jungle/land';
import { blueSights, passSights, peakSights, springsAround } from './sights';

/** Red earth that shows between the snow. */
const bare = {
  colors: [
    [190, 122, 92],
    [164, 104, 80],
  ],
  from: 0.6,
  to: 0.68,
  near: 0.62,
  wild: 0.75,
} as const;

/** Blue-white snow with red earth between it, a frozen stream, and dark conifers. The road is darker, so that dinos stand out. */
export const passLand: Land = {
  grass: [
    [168, 194, 220],
    [194, 214, 232],
    [218, 230, 240],
  ],
  wild: [
    [140, 172, 206],
    [170, 197, 224],
    [200, 217, 234],
  ],
  blades: [
    [156, 184, 212],
    [226, 237, 247],
    [250, 252, 255],
  ],
  wildBlades: [
    [142, 172, 204],
    [206, 224, 240],
    [242, 248, 253],
  ],
  dirt: [
    [172, 138, 122],
    [136, 104, 94],
  ],
  roadEdge: [150, 146, 164],
  plain: [170, 197, 224],
  bare,
  // Snow.
  moss: 0xf2f7fd,
  water: {
    deep: [138, 188, 218],
    shallow: [180, 218, 236],
    pale: [238, 247, 252],
    foam: [246, 251, 255],
    beach: [214, 228, 242],
    far: [164, 206, 228],
    frozen: true,
  },
  shade: [38, 58, 104],
  sun: 1,
  tufts: [0x9a8a6a, 0xb9a988, 0xe4eef7],
  pebbles: [0x8f8c9c, 0xaaa8b6, 0xc9d3e0, 0x9a7468],
  litter: { fern: 0, leaf: 0 },
  flora: {
    trees: ['snowyConifer', 'snowyConifer', 'snowyConifer', 'snowyConifer', 'iceSpikes'],
    low: [
      ...(['snowyRock', 'snowyRock', 'snowyRock', 'snowdrift', 'snowdrift', 'snowdrift'] as const),
      ...(['sapling', 'sapling', 'iceSpikes', 'redRock'] as const),
    ],
    groves: 0.55,
    entrance: 'snowyConifer',
    reeds: false,
    lilies: false,
    onMap: {
      trees: ['snowyConifer', 'snowyConifer', 'snowyConifer', 'snowyConifer', 'iceSpikes'],
      low: ['snowyRock', 'snowyRock', 'snowdrift', 'snowdrift', 'snowdrift', 'sapling', 'redRock'],
      share: { trees: 0.4, low: 0.4 },
    },
  },
  details: { tuft: 1.6, pebble: 2, twig: 0.15, bone: 0.05 },
  sights: passSights,
};

export const thePass = allOf(passLand);
const snowedIn = allOf({ ...passLand, bare: { ...bare, near: 0 } });
/** Where it is cold, only warm ground has no snow on it. */
export const snowLine = (map: MapDef): Country => goingOver(highlandLand, passLand, map);
/** A closed wood of conifers, with no cliffs in front of it. */
const pines = allOf({
  ...passLand,
  bare: { ...bare, near: 0 },
  flora: {
    ...passLand.flora,
    trees: ['snowyConifer'],
    low: ['sapling', 'sapling', 'sapling', 'snowdrift', 'snowdrift', 'snowyRock'],
    groves: null,
  },
  sights: springsAround,
});
/** Between cliffs of ice, where more of it stands around than trees. */
const blueIce = allOf({
  ...passLand,
  bare: { ...bare, near: 0 },
  flora: {
    ...passLand.flora,
    trees: ['iceSpikes', 'iceSpikes', 'snowyConifer'],
    low: ['iceSpikes', 'iceSpikes', 'snowdrift', 'snowdrift', 'snowyRock'],
  },
  sights: blueSights,
});
/** High up, where hardly a tree grows. */
const highUp = allOf({
  ...passLand,
  bare: { ...bare, near: 0 },
  flora: {
    ...passLand.flora,
    trees: ['iceSpikes', 'snowyConifer'],
    low: ['snowyRock', 'snowyRock', 'iceSpikes', 'snowdrift', 'snowdrift'],
    groves: 0.3,
  },
  sights: peakSights,
});
/** Those that look different from the rest of the pass, by the map's id. */
const special: Readonly<Record<string, Country>> = {
  'whistling-pines': pines,
  'blue-cave': blueIce,
  'winterclaws-peak': highUp,
};
export const passOf = ({ id, cold }: MapDef): Country => special[id] ?? (cold ? snowedIn : thePass);
