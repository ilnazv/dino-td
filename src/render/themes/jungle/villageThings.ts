import { Matrix4 } from 'three';
import type { Triple } from '../../dinos/look';
import { rand } from '../../noise';
import { colors, Kit } from '../../towers/kit';
import { DARK, flame, lying, stump } from './rubble';
import { totem as pole } from './totem';

/** Things between the huts, whole and broken. Each stands around the origin. */

const { PI, cos, sin } = Math;
const CLAY = 0xc4683f;
const FISH = [0x8fb7c4, 0xd98a6a] as const;

export function emptyRack(): Kit {
  const kit = new Kit();
  for (const side of [-1, 1]) {
    for (const lean of [-0.12, 0.12]) {
      kit.log([side * 0.48, 0, lean], [side * 0.45, 0.88, -lean * 0.3], 0.03, colors.wood);
    }
    kit.winding([side * 0.45, 0.76, 0], [side * 0.45, 0.84, 0], 0.055, 2);
  }
  return kit.log([-0.6, 0.8, 0], [0.6, 0.8, 0], 0.025, colors.paleWood);
}

/** Fish hang on it to dry. */
export function fishRack(): Kit {
  const kit = emptyRack();
  for (let i = 0; i < 5; i++) {
    const [x, color] = [-0.32 + i * 0.16, FISH[i % 2] ?? FISH[0]];
    kit.leaf([x, 0.72, 0], [x, 0.38, 0], [1, 0, 0], 0.12, color, 0xe5efef, 0.4);
    kit.leaf([x, 0.72, 0], [x, 0.82, 0], [1, 0, 0], 0.1, color, color);
  }
  return kit;
}

/** One to carry off. */
export function fish(): Kit {
  const kit = new Kit().leaf([0, 0, -0.2], [0, 0, 0.2], [0, 1, 0], 0.18, FISH[0], 0xe5efef, 0.5);
  return kit.leaf([0, 0, 0.18], [0, 0, 0.32], [0, 1, 0], 0.16, FISH[0]);
}

export function brokenRack(): Kit {
  const kit = fallenPoles();
  for (const [i, x] of [-0.3, 0.05, 0.4].entries()) {
    const [z, color] = [0.2 - i * 0.16, FISH[i % 2] ?? FISH[0]];
    kit.leaf([x, 0.05, z], [x + 0.28, 0.05, z + 0.1], [0, 0, 1], 0.12, color, 0xe5efef, 0.3);
  }
  return kit;
}

function fallenPoles(): Kit {
  const kit = new Kit();
  stump(kit, -0.48, 0, 0.28, 0.035);
  kit.log([0.5, 0, 0.05], [0.72, 0.55, 0.15], 0.03, colors.wood, { cap: colors.cut });
  kit.log([-0.5, 0.26, 0], [0.45, 0.03, 0.3], 0.025, colors.paleWood);
  lying(kit, 0.1, -0.2, 0.7, 0.03, 0.4);
  return kit;
}

/** Painted hides, stretched between poles. */
export function hideRack(): Kit {
  const kit = emptyRack();
  for (const [x, color, paint] of [
    [-0.21, colors.hide, colors.red],
    [0.21, 0xb58b5f, colors.teal],
  ] as const) {
    kit.box([0.34, 0.5, 0.03], [x, 0.52, 0], color, [0, 0, x * 0.15]);
    kit.box([0.2, 0.05, 0.036], [x, 0.58, 0], paint).box([0.12, 0.05, 0.036], [x, 0.46, 0], paint);
  }
  return kit;
}

export function fallenHides(): Kit {
  const kit = fallenPoles();
  kit.box([0.42, 0.03, 0.34], [-0.1, 0.07, 0.12], colors.hide, [0.1, 0.5, 0.15]);
  kit.box([0.2, 0.035, 0.06], [-0.1, 0.075, 0.12], colors.red, [0.1, 0.5, 0.15]);
  return kit.box([0.3, 0.03, 0.26], [0.38, 0.04, -0.12], 0xb58b5f, [0, 1.2, 0]);
}

/** Made of clay, with a painted band. */
export function jar(seed: number): Kit {
  const paint = [colors.cream, colors.teal, colors.yellow][seed % 3] ?? colors.cream;
  const profile = [
    [0.1, 0],
    [0.19, 0.14],
    [0.19, 0.24],
    [0.09, 0.36],
    [0.12, 0.42],
  ] as const;
  const kit = new Kit().lathe(profile, (ring) => (ring === 1 ? paint : CLAY), 10);
  kit.disc([0, 0.4, 0], 0.1, DARK, 10);
  return kit.winding([0, 0.34, 0], [0, 0.38, 0], 0.105, 1);
}

export function shards(seed: number): Kit {
  const kit = new Kit().disc([0.05, 0.012, 0.03], 0.3, 0x7d5136);
  kit
    .lathe(
      [
        [0.1, 0],
        [0.18, 0.12],
      ],
      CLAY,
      7,
    )
    .disc([0, 0.02, 0], 0.11, DARK, 8);
  for (let i = 0; i < 7; i++) {
    const [turn, far] = [i * 0.95 + seed, 0.2 + rand(i, 1, seed) * 0.16];
    const at: Triple = [cos(turn) * far, 0.035, sin(turn) * far];
    kit.box([0.11, 0.025, 0.09], at, i % 3 ? CLAY : colors.cream, [0.2, i * 1.7, 0.25]);
  }
  return kit;
}

/** Spears lean on it, and a shield hangs in the middle. */
export function weaponRack(): Kit {
  const kit = new Kit();
  for (const side of [-0.38, 0.38]) kit.log([side, 0, 0], [side, 0.55, 0], 0.04, colors.wood);
  kit.log([-0.48, 0.46, 0], [0.48, 0.46, 0], 0.03, colors.darkWood);
  for (const x of [-0.3, -0.14, 0.32]) spear(kit, [x, 0, 0.2], [x + 0.03, 0.9, -0.06]);
  kit.log([0.1, 0.36, 0.06], [0.1, 0.36, 0.1], 0.17, colors.hide, { sides: 10, cap: colors.red });
  return kit.log([0.1, 0.36, 0.1], [0.1, 0.36, 0.12], 0.08, colors.cream, { sides: 8 });
}

function spear(kit: Kit, from: Triple, to: Triple): void {
  kit.log(from, to, 0.016, colors.paleWood, { sides: 4 });
  const tip = to.map((end, i) => end + (end - (from[i] ?? 0)) * 0.18) as [number, number, number];
  kit.leaf(to, tip, [1, 0, 0], 0.07, colors.darkStone, colors.stone, 0.4);
}

export function scatteredWeapons(): Kit {
  const kit = new Kit();
  stump(kit, -0.38, 0, 0.2, 0.04);
  lying(kit, 0.25, -0.15, 0.5, 0.04, 0.3);
  spear(kit, [-0.45, 0.03, 0.1], [0.4, 0.03, 0.25]);
  spear(kit, [-0.1, 0.03, -0.3], [0.15, 0.03, 0.35]);
  kit.log([0.36, 0.02, 0.05], [0.37, 0.06, 0.05], 0.17, colors.hide, {
    sides: 10,
    cap: colors.red,
  });
  return kit;
}

/** Half a log on two stones. */
export function bench(): Kit {
  const kit = new Kit();
  for (const z of [-0.26, 0.26]) kit.rock([0, 0.05, z], 0.11, colors.stone, { seed: 3, flat: 0.8 });
  kit.log([0, 0.17, -0.42], [0, 0.17, 0.42], 0.1, colors.wood, { cap: colors.cut, sides: 8 });
  return kit.box([0.13, 0.02, 0.8], [0, 0.265, 0], colors.paleWood);
}

export function brokenBench(): Kit {
  const kit = new Kit().rock([0.03, 0.05, -0.28], 0.11, colors.stone, { seed: 3, flat: 0.8 });
  const wood = { cap: colors.cut, sides: 8 };
  kit.log([0.02, 0.18, -0.42], [0.06, 0.08, -0.02], 0.1, colors.wood, wood);
  return kit.log([-0.12, 0.09, 0.08], [0.18, 0.09, 0.4], 0.1, colors.wood, wood);
}

export function totem(height: number, seed: number, front: number): Kit {
  return pole(new Kit(), height, seed, front);
}

export function fallenTotem(height: number, seed: number): Kit {
  const kit = new Kit().rock([0, 0.03, 0], 0.24, colors.stone, { seed, flat: 0.6, moss: 0.7 });
  stump(kit, 0, 0, 0.16, 0.15);
  const flat = new Matrix4()
    .makeRotationY(-0.7 - seed)
    .multiply(new Matrix4().makeRotationZ(-PI / 2));
  // On its back, so that the faces look up.
  const short = pole(new Kit(), height * 0.8, seed, -PI / 2);
  return kit.join(short, flat.setPosition(cos(0.7 + seed) * 0.1, 0.16, sin(0.7 + seed) * 0.1));
}

export function torch(): Kit {
  const kit = new Kit().rock([0, 0.02, 0], 0.13, colors.darkStone, { seed: 6, flat: 0.7 });
  kit.log([0, 0, 0], [0, 0.72, 0], 0.035, colors.wood);
  kit.winding([0, 0.62, 0], [0, 0.74, 0], 0.06, 3);
  flame(kit, [0, 0.74, 0], 0.28);
  return kit;
}

export function fallenTorch(): Kit {
  const kit = new Kit().rock([0, 0.02, 0], 0.13, colors.darkStone, { seed: 6, flat: 0.7 });
  stump(kit, 0, 0, 0.18, 0.035);
  kit.log([0.1, 0.05, 0.05], [0.5, 0.05, 0.2], 0.035, colors.wood);
  return kit
    .log([0.46, 0.05, 0.185], [0.58, 0.05, 0.23], 0.06, DARK)
    .disc([0.55, 0.012, 0.2], 0.16, DARK);
}

/** With two wheels, loaded with gourds. */
export function cart(): Kit {
  const kit = new Kit();
  kit.box([0.72, 0.05, 0.44], [0, 0.27, 0], colors.paleWood);
  for (const z of [-0.22, 0.22]) kit.box([0.74, 0.14, 0.04], [0, 0.36, z], colors.wood);
  for (const x of [-0.36, 0.36]) kit.box([0.04, 0.14, 0.44], [x, 0.36, 0], colors.wood);
  for (const z of [-0.29, 0.29]) wheel(kit, [-0.02, 0.21, z], 0);
  kit.log([0.36, 0.27, 0], [0.8, 0.1, 0], 0.03, colors.darkWood);
  for (let i = 0; i < 6; i++) {
    const at: Triple = [-0.24 + (i % 3) * 0.23, 0.38, i < 3 ? -0.1 : 0.1];
    kit.ball(at, 0.11, [0xe08a2e, 0xd9a03a, 0x8fae3f][i % 3] ?? 0xe08a2e, [1, 0.85, 1]);
  }
  return kit;
}

/** `tilt` lays it down, in radians. */
function wheel(kit: Kit, at: Triple, tilt: number): void {
  const round = new Kit().log([0, 0, -0.03], [0, 0, 0.03], 0.21, colors.darkWood, {
    sides: 12,
    cap: colors.wood,
  });
  round.log([0, 0, -0.05], [0, 0, 0.05], 0.05, colors.cut, { sides: 6 });
  kit.join(round, new Matrix4().makeRotationX(tilt).setPosition(...at));
}

export function brokenCart(): Kit {
  const kit = new Kit().box([0.72, 0.05, 0.44], [0, 0.14, 0], colors.paleWood, [0.35, 0, 0.12]);
  kit.box([0.74, 0.14, 0.04], [0.02, 0.24, -0.2], colors.wood, [0.35, 0.1, 0.12]);
  wheel(kit, [-0.1, 0.2, -0.3], 0.2);
  wheel(kit, [0.42, 0.05, 0.42], PI / 2);
  kit.log([0.36, 0.05, -0.1], [0.75, 0.03, -0.3], 0.03, colors.darkWood);
  for (const [i, [x, z]] of (
    [
      [-0.35, 0.36],
      [0.05, 0.42],
      [0.6, 0.1],
    ] as const
  ).entries()) {
    kit.ball([x, 0.07, z], 0.11, i % 2 ? 0x8fae3f : 0xe08a2e, [1, 0.7, 1]);
  }
  return kit;
}

/** A small house for supplies on stilts, with a ladder. */
export function storehouse(): Kit {
  const kit = new Kit();
  for (const x of [-0.36, 0.36]) {
    for (const z of [-0.36, 0.36]) {
      kit.rock([x, 0.03, z], 0.11, colors.stone, { seed: 5, flat: 0.7 });
      kit.log([x, 0, z], [x * 0.95, 0.58, z * 0.95], 0.05, colors.wood);
    }
  }
  kit.box([1, 0.06, 1], [0, 0.6, 0], colors.paleWood);
  kit
    .box([0.74, 0.42, 0.74], [0, 0.84, 0], colors.hide)
    .box([0.76, 0.07, 0.76], [0, 0.86, 0], colors.orange);
  kit.box([0.03, 0.3, 0.24], [0.375, 0.8, 0.12], DARK);
  strawRoof(kit, 1.02);
  for (const z of [0, 0.22]) kit.log([0.85, 0, z], [0.5, 0.64, z], 0.022, colors.darkWood);
  for (let i = 1; i < 5; i++) {
    const [x, y] = [0.85 - i * 0.07, i * 0.13];
    kit.log([x, y, -0.02], [x, y, 0.24], 0.018, colors.paleWood);
  }
  return kit;
}

/** Four sloping sides in two layers. */
function strawRoof(kit: Kit, base: number): void {
  for (const [low, high, from, to] of [
    [0, 0.22, 0.6, 0.36],
    [0.2, 0.5, 0.42, 0.04],
  ] as const) {
    for (let side = 0; side < 4; side++) {
      const at = (corner: number, out: number, y: number): Triple => {
        const turn = ((side + corner) * PI) / 2 + PI / 4;
        return [cos(turn) * out * Math.SQRT2, base + y, sin(turn) * out * Math.SQRT2];
      };
      const color = side % 2 ? colors.straw : 0xe6c673;
      kit.face([at(0, from, low), at(0, to, high), at(1, to, high), at(1, from, low)], color);
    }
  }
}

/** Its stilts gave way. The roof lies on the rest. */
export function fallenStorehouse(): Kit {
  const kit = new Kit();
  stump(kit, -0.36, -0.36, 0.3, 0.05);
  stump(kit, 0.36, -0.36, 0.18, 0.05);
  lying(kit, 0.35, 0.5, 0.6, 0.05, 0.5);
  lying(kit, -0.45, 0.35, 0.5, 0.05, 1.8);
  kit.box([1, 0.06, 1], [0, 0.16, 0], colors.paleWood, [0.25, 0.2, 0.1]);
  kit.box([0.74, 0.16, 0.05], [0, 0.24, -0.3], colors.hide, [0.25, 0.2, 0.1]);
  const roof = new Kit();
  strawRoof(roof, 0);
  const tilt = new Matrix4().makeRotationZ(-0.3).multiply(new Matrix4().makeRotationY(0.5));
  kit.join(roof, tilt.setPosition(0.25, 0.2, 0.2));
  return kit
    .ball([-0.5, 0.08, 0.1], 0.1, 0xe08a2e, [1, 0.75, 1])
    .ball([0.75, 0.08, -0.35], 0.1, 0x8fae3f);
}
