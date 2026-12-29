import { type WorldKind, worldPlants } from '../worldPlants';

export type TreeKind = 'broad' | 'kapok' | 'golden' | 'blossom' | 'tall' | 'palm' | 'treeFern';
export type LowKind =
  'bigLeaf' | 'shrub' | 'fern' | 'flowers' | 'mossyRock' | 'fallenLog' | 'mushrooms' | 'totem';
/** These grow only near the river. */
export type RiverKind = 'reeds' | 'horsetail' | 'cycad';
export type PlantKind = TreeKind | LowKind | RiverKind | WorldKind;

/** What grows in a land. A kind is picked as often as it is named. */
export interface Flora {
  /** Tried at each spot, with low plants around it. */
  readonly trees: readonly PlantKind[];
  readonly low: readonly PlantKind[];
  /** The share of spots with a tree in the groves near the map. Null for a closed forest. */
  readonly groves: number | null;
  /** The tree that leans over the start of the road and hides where dinos come from. It has a wide crown. */
  readonly entrance: PlantKind;
  /** Whether reeds stand along the water, and lilies float on it. */
  readonly reeds: boolean;
  readonly lilies: boolean;
  /** Without it, the same grows there as around levels. */
  readonly onMap?: MapFlora;
}

/** What grows on the map of levels, where plants are smaller and hide less. */
interface MapFlora {
  readonly trees: readonly PlantKind[];
  readonly low: readonly PlantKind[];
  /** The share of the spots with room where something grows. Less than 1 lets the ground show. */
  readonly share: { readonly trees: number; readonly low: number };
}

/** What grows on the map of levels of a land. */
export const mapFlora = ({ trees, low, onMap }: Flora): MapFlora =>
  onMap ?? { trees, low, share: { trees: 0.3, low: 0.4 } };

/** How high the two totems behind the map are. */
export const TOTEMS = { tall: 1.7, small: 1.3 } as const;

/** How often a kind grows among its like, its lowest and greatest height, and height per radius. */
type Growth = readonly [often: number, low: number, high: number, slim: number];
const trees: Readonly<Record<TreeKind, Growth>> = {
  kapok: [7, 2.8, 4.6, 1.72],
  tall: [4, 3.8, 5.6, 2.5],
  palm: [4, 2.8, 4, 2],
  treeFern: [2, 2, 2.8, 1.35],
  golden: [1, 2.8, 3.8, 1.72],
  blossom: [2, 2.6, 3.2, 1.72],
  // Only in the meadow.
  broad: [0, 2.6, 3.4, 1.72],
};
const undergrowth: Readonly<Record<Exclude<LowKind, 'totem'>, Growth>> = {
  bigLeaf: [4, 0.7, 1.2, 0.95],
  shrub: [2, 0.6, 0.95, 0.8],
  fern: [4, 0.4, 0.7, 0.65],
  flowers: [3, 0.5, 0.75, 0.9],
  mossyRock: [2, 0.4, 0.65, 0.8],
  fallenLog: [2, 0.5, 0.6, 0.6],
  mushrooms: [2, 0.4, 0.55, 1.1],
};
const riverPlants: Readonly<Record<RiverKind, Growth>> = {
  reeds: [0, 0.5, 0.85, 1.7],
  horsetail: [4, 0.9, 1.4, 1.9],
  cycad: [3, 0.6, 0.9, 0.8],
};
const growths = { ...trees, ...undergrowth, ...riverPlants };

/** A kind's lowest and greatest height around a level, and its height per radius. */
export function growthOf(kind: PlantKind): { low: number; high: number; slim: number } {
  if (kind === 'totem') return { low: TOTEMS.small, high: TOTEMS.tall, slim: 3.5 };
  if (kind in worldPlants) return worldPlants[kind as WorldKind];
  const [, low, high, slim] = growths[kind as keyof typeof growths];
  return { low, high, slim };
}

/** Every kind as many times as it should be picked. */
const pool = <Kind extends PlantKind>(all: Readonly<Record<Kind, Growth>>) =>
  (Object.keys(all) as Kind[]).flatMap((kind) => Array<Kind>(all[kind][0]).fill(kind));

export const jungleFlora: Flora = {
  trees: pool(trees),
  low: pool(undergrowth),
  groves: null,
  entrance: 'kapok',
  reeds: false,
  lilies: false,
  onMap: {
    trees: [
      ...(['kapok', 'kapok', 'kapok', 'tall', 'tall', 'palm', 'palm'] as const),
      ...(['treeFern', 'blossom', 'blossom', 'golden'] as const),
    ],
    low: ['bigLeaf', 'fern', 'shrub', 'flowers', 'mossyRock', 'mushrooms'],
    share: { trees: 1, low: 1 },
  },
};
/** Its trees are broad, and stand apart. */
export const meadowFlora: Flora = {
  trees: [
    ...pool({ palm: trees.palm, treeFern: trees.treeFern }),
    ...(['broad', 'broad', 'broad', 'broad', 'kapok', 'kapok', 'golden'] as const),
  ],
  low: [
    ...pool(riverPlants),
    ...Array<PlantKind>(5).fill('flowers'),
    ...(['fern', 'shrub', 'shrub', 'mossyRock', 'mossyRock', 'bigLeaf'] as const),
  ],
  groves: 0.6,
  entrance: 'kapok',
  reeds: true,
  lilies: true,
  onMap: {
    trees: ['broad', 'broad', 'palm', 'treeFern'],
    low: ['bigLeaf', 'fern', 'shrub', 'flowers', 'cycad', 'horsetail'],
    share: { trees: 0.3, low: 0.4 },
  },
};
