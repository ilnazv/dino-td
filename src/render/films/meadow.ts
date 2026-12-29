import { Color, type Group, Vector3 } from 'three';
import { tilesFromRiver } from '../../sim/river';
import type { MapDef } from '../../sim/types';
import type { Facets } from '../bake';
import { Blocks } from '../blocks';
import { mix, rand } from '../noise';
import { bakeLight } from '../stage';
import { dirtRoad } from '../themes/jungle/dirtRoad';
import { besideRoad, exitOf, VILLAGE } from '../themes/jungle/jungleLayout';
import { placeDetails } from '../themes/jungle/mapDetails';
import { looks } from '../themes/jungle/smallThings';

/** Where the grass grows: tiles from the end of the path, tiles to each side, and tufts that are tried. */
const MEADOW = { from: -7, to: VILLAGE.near - 0.4, side: 4.5, tufts: 2600 } as const;
/** Tiles from the edge of the road where it starts, and where it is as high as it gets. */
const VERGE = { from: 0.05, to: 0.7 } as const;

const tuft = grass(9, 0.024, 0.24);
/** Leaves and a stalk under a flower. From near the ground its own stem is too thin to see. */
const stalk: Facets = joined(grass(5, 0.016, 0.075), grass(2, 0.011, 0.105, 0));

/** Grass next to the end of the road, for a camera near the ground. The flowers there get stalks. */
export function addMeadow(
  to: Group,
  map: MapDef,
  tufts: readonly number[] = looks.tuft.colors,
): void {
  const exit = exitOf(map);
  const road = dirtRoad(map);
  const blocks = new Blocks();
  for (let i = 0; i < MEADOW.tufts; i++) {
    const chance = (choice: number) => rand(i, choice, 77);
    const along = mix(MEADOW.from, MEADOW.to, chance(1));
    // Most of it is near the road, where the camera passes.
    const aside = MEADOW.side * chance(2) ** 1.5 * (chance(3) < 0.5 ? -1 : 1);
    const { x, y } = besideRoad(exit, along, aside);
    const edge = Math.min(road.edge(x, y), tilesFromRiver(map, { x, y }));
    if (edge < VERGE.from) continue;
    const grown = Math.min(1, edge / VERGE.to);
    const size = mix(0.45, 1, grown) * mix(0.75, 1.3, chance(4));
    const tint = new Color(tufts[Math.floor(chance(5) * tufts.length)]);
    const turn = chance(6) * 2 * Math.PI;
    blocks.add(tuft, { x, z: y, width: size, height: size, turn, tint });
  }
  const green = new Color(tufts[0]);
  for (const { name, x, z, size, turn } of placeDetails(map)) {
    if (name !== 'daisy' && name !== 'bloom') continue;
    const height = name === 'bloom' ? size * 1.45 : size;
    blocks.add(stalk, { x, z, width: size, height, turn, tint: green });
  }
  to.add(...blocks.build({ flat: true }));
}

/** Blades around a point that lean outwards. They are darker at the root, and lit like the ground. */
function grass(blades: number, halfWidth: number, height: number, lean = 0.42): Facets {
  const [positions, colors]: [number[], number[]] = [[], []];
  const paint = (white: number) =>
    bakeLight(new Color(white, white, white), new Vector3(0, 1, 0)).toArray();
  const [root, tip] = [paint(0.6), paint(1.1)];
  for (let i = 0; i < blades; i++) {
    const turn = (i / blades) * (lean ? 2 : 1) * Math.PI + (i % 3) * 0.2;
    const [cos, sin] = [Math.cos(turn), Math.sin(turn)];
    const tall = height * (lean ? 0.6 + 0.4 * rand(i, 1, 78) : 1);
    const out = tall * lean * (0.5 + rand(i, 2, 78));
    positions.push(-sin * halfWidth, 0, cos * halfWidth, sin * halfWidth, 0, -cos * halfWidth);
    positions.push(cos * out, tall, sin * out);
    colors.push(...root, ...root, ...tip);
  }
  return { positions, colors };
}

function joined(a: Facets, b: Facets): Facets {
  return {
    positions: [...a.positions, ...b.positions],
    colors: [...a.colors, ...b.colors],
  };
}
