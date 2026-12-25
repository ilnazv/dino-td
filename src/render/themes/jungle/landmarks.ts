import { Color, Group, Matrix4, type Mesh, Vector3 } from 'three';
import { Blocks } from '../../blocks';
import { colors, Kit, once } from '../../towers/kit';
import { hut } from './huts';
import { growthOf, type PlantKind } from './jungleLayout';
import { createJungleObstacle } from './obstacles';
import { plantShape } from './plants';
import { totem } from './totem';
import { storehouse, torch } from './villageThings';

/** An object of the levels: its id, tiles from the middle, size and turn in radians. */
type Thing = readonly [id: string, x: number, z: number, scale: number, turn?: number];
/** A plant: tiles from the middle, height, which of its shapes from 0 to 1, and brightness. */
type Growing = readonly [
  kind: PlantKind,
  x: number,
  z: number,
  height: number,
  choice: number,
  shade?: number,
];

interface Landmark {
  readonly things: readonly Thing[];
  readonly plants: readonly Growing[];
  readonly extra?: () => Mesh;
}

/** Where the camera looks from, for what has a face. */
const TO_FRONT = Math.PI / 4;

/** What stands at each level's place, by the level's id. Others have an empty clearing. */
const landmarks: Readonly<Record<string, Landmark>> = {
  valley: {
    things: [
      ['pond', 0.1, 0.1, 0.8],
      ['boulder', 1.05, -0.35, 0.8],
    ],
    plants: [
      ['palm', -0.75, -0.75, 2, 0.1],
      ['palm', -0.2, -1.2, 1.5, 0.5],
      ['flowers', -0.95, 0.65, 0.45, 0.2],
      ['fern', 1.1, 0.35, 0.4, 0.8],
      ['shrub', -1.25, 0, 0.6, 0.4],
    ],
  },
  horseshoe: {
    things: [['stones', 0, 0, 1]],
    plants: [
      ['blossom', -0.9, -0.95, 1.9, 0.2],
      ['golden', 0.25, -1.45, 1.6, 0.6],
      // In the shape of the level's road.
      ...Array.from({ length: 7 }, (_, i): Growing => {
        const turn = -0.75 + i * 0.5;
        return ['flowers', Math.cos(turn) * 1.15, Math.sin(turn) * 1.15, 0.42, (i % 3) / 3];
      }),
    ],
  },
  switchback: {
    things: [
      ['rocks', -0.35, -0.35, 1.05],
      ['log', 0.35, 0.85, 0.75],
      ['stump', 1.15, 0.1, 0.8],
      ['boulder', -1.2, 0.6, 0.6],
    ],
    plants: [
      ['tall', -1.1, -1, 2.3, 0.1],
      ['tall', 0.4, -1.3, 1.9, 0.5],
      ['fern', 1.1, 0.75, 0.4, 0.8],
    ],
  },
  crossing: {
    things: [
      ['snapper', -0.95, 0.55, 1],
      ['snapper', 0.65, 0.8, 0.75, 1],
      ['nest', 0.85, -0.6, 0.8],
    ],
    plants: [
      ['treeFern', -0.9, -0.7, 1.7, 0.1],
      ['treeFern', -0.05, -1.35, 1.4, 0.5],
      ['bigLeaf', 1.2, 0.15, 0.6, 0.8],
    ],
    extra: once(signpost),
  },
  spiral: {
    things: [
      ['skeleton', 0.1, 0.45, 1.15],
      ['mound', 1.15, -0.45, 0.8],
    ],
    plants: [
      ['kapok', -0.95, -0.7, 2.3, 0.1, 0.72],
      ['kapok', 0.25, -1.3, 1.9, 0.5, 0.66],
      ['mushrooms', -0.95, 0.75, 0.5, 0.2],
      ['mushrooms', 1.15, 0.6, 0.4, 0.8],
    ],
    extra: once(() => new Kit().join(totem(new Kit(), 1.2, 2, TO_FRONT), placed(-0.2, -0.35))),
  },
};

/** What makes a level special, about 3 tiles wide and built from what stands in the levels. */
export function createLandmark(level: string): Group {
  const model = new Group();
  const landmark = landmarks[level];
  if (!landmark) return model;
  for (const [id, x, z, scale, turn = 0] of landmark.things) {
    const thing = createJungleObstacle(id);
    if (!thing) throw new Error(`The jungle has no ${id}`);
    thing.position.set(x, 0, z);
    thing.scale.setScalar(scale);
    thing.rotation.y = turn;
    model.add(thing);
  }
  const blocks = new Blocks();
  for (const [kind, x, z, height, choice, shade = 1] of landmark.plants) {
    const tint = new Color(shade, shade, shade);
    const width = height / growthOf(kind).slim;
    blocks.add(plantShape(kind, choice), { x, z, width, height, tint });
  }
  model.add(...blocks.build());
  if (landmark.extra) model.add(landmark.extra());
  return model;
}

/** Two boards that point different ways, where the road crosses itself. */
function signpost(): Kit {
  return new Kit()
    .log([0, 0, 0], [0, 1.35, 0], 0.06, colors.wood, { cap: colors.cut })
    .box([0.85, 0.2, 0.05], [0.2, 1.12, 0.06], colors.paleWood, [0, 0.35, 0.08])
    .box([0.85, 0.2, 0.05], [-0.1, 0.82, 0.08], colors.cut, [0, 1.25, -0.06])
    .rock([0, 0, 0], 0.22, colors.stone, { flat: 0.6 });
}

/** The village that the player protects, where the road begins. */
export const createHome = once(() =>
  new Kit()
    .join(hut(1, colors.red), placed(-0.8, -0.6, 0.85, -0.5))
    .join(hut(2, colors.teal), placed(0.75, -0.95, 0.7, -1))
    .join(hut(3, colors.orange), placed(-1, 0.95, 0.65, 0.1))
    .join(storehouse(), placed(-0.05, -1.9, 0.7, -0.8))
    .join(torch(), placed(0.35, 0.6, 0.8))
    .join(totem(new Kit(), 1.2, 1, TO_FRONT), placed(1.15, 0.1, 0.9)),
);

function placed(x: number, z: number, scale = 1, turn = 0): Matrix4 {
  return new Matrix4()
    .makeRotationY(turn)
    .scale(new Vector3(scale, scale, scale))
    .setPosition(x, 0, z);
}
