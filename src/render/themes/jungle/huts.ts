import { Matrix4, Quaternion, Vector3 } from 'three';
import type { Triple } from '../../dinos/look';
import { rand } from '../../noise';
import { colors, Kit } from '../../towers/kit';
import { DARK } from './rubble';

const { PI, cos, sin } = Math;
const INSIDE = 0x7a5638;
const EAVES = 0.58;
const SIDES = 16;
const STRAWS = 18;
const straw = [0xd9b45c, 0xe6c673, 0xc9a04c, 0xdcb963] as const;
/** The layers of the roof from the lowest: radius and height of its lower and upper edge. */
const layers = [
  [1, 0.5, 0.66, 0.8],
  [0.76, 0.78, 0.42, 1.06],
  [0.5, 1.03, 0.09, 1.36],
] as const;

/** A round hut with its door towards +x, and the colour of its painted band and door. */
export function hut(seed: number, paint: number): Kit {
  const kit = walls(paint, seed);
  thatch(kit, seed);
  return ridge(kit);
}

/** What holds the straw together at the top. */
function ridge(kit: Kit): Kit {
  kit.ring([0, 1.33, 0], 0.1, 0.03, colors.rope);
  for (const [x, z] of [
    [0.2, 0.1],
    [-0.18, 0.12],
    [0.02, -0.22],
  ] as const) {
    const pole = { sides: 4, cap: colors.cut };
    kit.log([-x * 0.4, 1.2, -z * 0.4], [x, 1.62, z], 0.022, colors.darkWood, pole);
  }
  return kit;
}

/** Straw is missing on two sides, so that rafters and the dark inside show. */
export function hutWithTornRoof(seed: number, paint: number): Kit {
  const kit = walls(paint, seed);
  const torn = (straw: number, layer: number) =>
    (straw + seed * 5 + layer * 2) % 9 < (layer === 2 ? 2 : 4) - rand(straw, layer, seed) * 1.4;
  thatch(kit, seed, torn);
  // Under the straw.
  kit.cone([0, 0.5, 0], 0.9, 0.8, DARK, undefined, SIDES);
  for (let i = 0; i < 10; i++) {
    const [c, s] = [cos((i / 5) * PI), sin((i / 5) * PI)];
    kit.log([c * 0.95, 0.5, s * 0.95], [0, 1.33, 0], 0.025, colors.wood, { sides: 4 });
  }
  for (let i = 0; i < 6; i++) {
    const turn = i * 1.05 + seed;
    const far = 1.02 + rand(i, 8, seed) * 0.12;
    const at: Triple = [cos(turn) * far, 0.02, sin(turn) * far];
    kit.box([0.22, 0.03, 0.09], at, straw[i % straw.length] ?? straw[0], [0, i * 1.9, 0.1]);
  }
  return ridge(kit);
}

/** Its roof has slid off and leans against it, and a wall has fallen in, so that one can look inside. */
export function hutWithBrokenWall(seed: number, paint: number): Kit {
  const gap = 3 + seed * 3;
  const kit = walls(paint, seed, (side) => {
    const into = Math.abs(((side - gap + SIDES * 1.5) % SIDES) - SIDES / 2);
    return into > 2 ? EAVES - 0.01 : 0.06 + into * 0.12;
  });
  kit.disc([0, 0.012, 0], 0.68, DARK, SIDES);
  // A bed of furs.
  kit.box([0.55, 0.08, 0.3], [-0.2, 0.06, -0.15], colors.hide, [0, 0.5, 0]);
  kit.box([0.14, 0.05, 0.26], [-0.4, 0.12, -0.04], colors.cream, [0, 0.5, 0]);
  for (let i = 0; i < 5; i++) {
    const [c, s] = [cos(i * 1.26 + 0.4), sin(i * 1.26 + 0.4)];
    const inner = 0.1 + rand(i, 1, seed) * 0.3;
    const end: Triple = [c * inner, EAVES + 0.75 * (0.65 - inner), s * inner];
    kit.log([c * 0.66, EAVES, s * 0.66], end, 0.028, colors.darkWood, { sides: 4 });
  }
  const roof = new Kit();
  thatch(roof, seed);
  return kit.join(roof, placed([-0.95, -0.02, 0.35], 0.75, [0.8, 0.62, 0.8]));
}

export function hutRuin(seed: number, paint: number): Kit {
  const kit = foundation(seed).disc([0, 0.012, 0], 0.7, DARK, SIDES);
  wall(kit, paint, (side) => {
    const high = rand(side, 3, seed);
    return side < 2 || side > 13 || high < 0.3 ? 0 : 0.08 + high * 0.3;
  });
  const heap = new Kit();
  thatch(heap, seed);
  kit.join(heap, placed([0.3, -0.08, 0.28], 0.1, [0.72, 0.28, 0.72]));
  for (const [i, turn] of [0.6, -0.5, 1.9, 2.6].entries()) {
    const [c, s] = [cos(turn) * 0.5, sin(turn) * 0.5];
    const [x, z] = [rand(i, 1, seed) - 0.6, rand(i, 2, seed) - 0.6];
    const beam = { sides: 5, cap: colors.cut };
    kit.log([x - c, 0.05, z - s], [x + c, 0.12 + i * 0.05, z + s], 0.04, colors.darkWood, beam);
  }
  return kit;
}

/** Stones, walls with posts, and the door between tusks. */
function walls(paint: number, seed: number, height: (side: number) => number = () => EAVES): Kit {
  const kit = foundation(seed);
  wall(kit, paint, height);
  for (let i = 0; i < 8; i++) {
    if (height(i * 2) < EAVES / 2) continue;
    const [c, s] = [cos(((i + 0.5) / 8) * 2 * PI), sin(((i + 0.5) / 8) * 2 * PI)];
    const [foot, top]: [Triple, Triple] = [
      [c * 0.71, 0, s * 0.71],
      [c * 0.67, 0.6, s * 0.67],
    ];
    kit.log(foot, top, 0.035, colors.darkWood, { sides: 5 });
  }
  kit.box([0.08, 0.46, 0.36], [0.67, 0.23, 0], DARK);
  kit.box([0.04, 0.44, 0.13], [0.73, 0.24, -0.12], paint, [0, 0.2, 0]);
  for (const side of [-1, 1]) {
    const tusk: Triple[] = [
      [0.74, 0, side * 0.27],
      [0.84, 0.28, side * 0.29],
      [0.8, 0.52, side * 0.14],
      [0.78, 0.6, side * 0.05],
    ];
    kit.bend(tusk, (t) => 0.045 * (1 - t * 0.75), colors.bone);
  }
  return kit;
}

function foundation(seed: number): Kit {
  const kit = new Kit();
  for (let i = 0; i < 12; i++) {
    const at: Triple = [cos((i / 6) * PI) * 0.73, 0.04, sin((i / 6) * PI) * 0.73];
    const stone = i % 2 ? colors.stone : colors.darkStone;
    kit.rock(at, 0.12, stone, { seed: i + seed, flat: 0.7, moss: 0.85 });
  }
  return kit;
}

/** A round wall of hides with a painted band. It may be of another height on each side. */
function wall(kit: Kit, paint: number, height: (side: number) => number): void {
  const hides = [0xb58b5f, colors.hide, colors.hide] as const;
  for (let side = 0; side < SIDES; side++) {
    const top = height(side);
    const at = (turn: number, y: number, r = 0.7 - y * 0.08): Triple => {
      const angle = ((side + turn) / SIDES) * 2 * PI;
      return [cos(angle) * r, y, sin(angle) * r];
    };
    const strips = [
      [0, 0.22, hides[side % 3] ?? colors.hide],
      [0.22, 0.32, side % 2 ? paint : colors.cream],
      [0.32, EAVES, hides[side % 3] ?? colors.hide],
    ] as const;
    for (const [low, high, color] of strips) {
      if (top <= low) continue;
      const y = Math.min(high, top);
      kit.face([at(0, low), at(0, y), at(1, y), at(1, low)], color);
    }
    // Where it is broken, its inside shows.
    if (top > 0 && top < EAVES) {
      kit.face([at(0, 0), at(1, 0), at(1, top), at(0, top)], INSIDE);
    }
  }
}

/** Layers of straw with ragged ends. */
function thatch(
  kit: Kit,
  seed: number,
  torn: (straw: number, layer: number) => boolean = () => false,
): void {
  for (const [layer, [lowRadius, low, highRadius, high]] of layers.entries()) {
    for (let i = 0; i < STRAWS; i++) {
      if (torn(i, layer)) continue;
      const at = (step: number, r: number, y: number): Triple => {
        const angle = ((i + step) / STRAWS) * 2 * PI + layer * 0.17;
        return [cos(angle) * r, y, sin(angle) * r];
      };
      const [left, right] = [at(0, lowRadius, low), at(1, lowRadius, low)];
      const color = straw[Math.floor(rand(i, layer, seed) * straw.length)] ?? straw[0];
      kit.face([left, at(0, highRadius, high), at(1, highRadius, high), right], color);
      const end = at(0.6, lowRadius * 1.06, low - 0.1 - rand(i, layer + 5, seed) * 0.08);
      kit.face([left, right, end], i % 2 ? 0xc0933f : 0xd2a950);
    }
  }
}

/** Tilted around z, and then moved. */
function placed(at: Triple, tilt: number, size: Triple): Matrix4 {
  const turn = new Quaternion().setFromAxisAngle(new Vector3(0, 0, 1), tilt);
  return new Matrix4().compose(new Vector3(...at), turn, new Vector3(...size));
}
