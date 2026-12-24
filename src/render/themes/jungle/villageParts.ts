import { CylinderGeometry, IcosahedronGeometry, Matrix4, Vector3 } from 'three';
import type { Part } from '../../bake';
import type { Favorite, Triple } from '../../dinos/look';
import { rand } from '../../noise';
import { colors, Kit } from '../../towers/kit';
import { hut, hutRuin, hutWithBrokenWall, hutWithTornRoof } from './huts';
import { HUTS, VILLAGE } from './jungleLayout';
import { DARK, FLAMES, flame, lying, stump } from './rubble';
import * as things from './villageThings';

const { PI, cos, sin } = Math;

/** Tiles between the middle of the road and each side of the gate. */
const GATE = 0.95;
const POSTS = 3;
const POST_SPACING = 0.24;
/** Which way each hut's door faces, in radians, and its paint. */
const huts = [
  [-0.5, colors.red],
  [-0.8, colors.teal],
  [0.9, colors.orange],
  [0.5, 0x7a5aa8],
] as const;
const baskets = [
  [3.1, -1.35, 0xd9482f],
  [3.55, -1.6, 0xe8a33a],
  [3.1, 1.4, 0xe8a33a],
  [3.6, 1.6, 0x9b59a8],
] as const;
/** Something that dinos can break, in tiles from the end of the path and aside from the road. */
export interface Breakable {
  readonly x: number;
  readonly z: number;
  /** Tiles that the dust covers when it breaks. */
  readonly size: number;
  /**
   * Its shapes: whole first, and then after each time it is broken. `front` is the turn that faces the
   * camera, in radians from +z.
   */
  readonly states: readonly ((front: number) => Kit)[];
  /** Where a dino stands to attack it. */
  readonly from: { readonly x: number; readonly z: number };
  /** What a small dino carries off, which leaves only `crumbs` behind. */
  readonly loot?: { readonly load: () => Kit; readonly crumbs: () => Kit };
}

const allHuts = HUTS.map(([x, z, size], i): Breakable => {
  const [turn, paint] = huts[i] ?? huts[0];
  const place = new Matrix4().makeRotationY(turn).scale(new Vector3(size, size, size));
  place.setPosition(x, 0, z);
  const states = [hut, hutWithTornRoof, hutWithBrokenWall, hutRuin].map(
    (build) => () => new Kit().join(build(i + 1, paint), place),
  );
  const from = { x, z: Math.sign(z) * (Math.abs(z) - size * 0.75 - 0.75) };
  return { x, z, size, from, states };
});
const campfire: Breakable = {
  x: 5.1,
  z: 0.95,
  size: 0.5,
  from: { x: 5.1, z: 0.1 },
  states: [() => fire(true), () => fire(false)],
  loot: { load: () => meat(new Kit(), [0, 0, 0]), crumbs: () => fire(false) },
};

const allBaskets = baskets.map(
  ([x, z, fruit]): Breakable => ({
    x,
    z,
    size: 0.4,
    from: { x, z: Math.sign(z) * (Math.abs(z) - 0.75) },
    states: [() => basket(x, z, fruit), () => spilledBasket(x, z, fruit)],
    loot: { load: () => basket(0, 0, fruit), crumbs: () => crumbs(x, z, fruit) },
  }),
);
const fence = [0, 1, 2].flatMap((section) => [fenceSection(section, 1), fenceSection(section, -1)]);
const theGate: Breakable = {
  x: VILLAGE.near,
  z: 0,
  size: 0.9,
  from: { x: VILLAGE.near - 0.5, z: 0 },
  states: [() => gate(true), () => gate(false)],
};

/** Something small that stands at a spot, whole and broken, turned by some radians. */
function thing(
  x: number,
  z: number,
  size: number,
  [whole, broken]: readonly [(front: number) => Kit, () => Kit],
  turn = 0,
): Breakable {
  const place = new Matrix4().makeRotationY(turn).setPosition(x, 0, z);
  const states = [whole, broken].map(
    (build) => (front: number) => new Kit().join(build(front - turn), place),
  );
  const from = { x, z: Math.sign(z) * Math.max(0.1, Math.abs(z) - 0.75) };
  return { x, z, size, from, states };
}

const fish: Breakable = {
  ...thing(5.65, -2.95, 0.6, [things.fishRack, things.brokenRack]),
  loot: {
    load: things.fish,
    crumbs: () => new Kit().join(things.emptyRack(), new Matrix4().setPosition(5.65, 0, -2.95)),
  },
};
const jars = (
  [
    [5.45, -1.75, 1],
    [5.85, -1.95, 2],
    [5.7, 2.05, 3],
  ] as const
).map(([x, z, seed]) => thing(x, z, 0.35, [() => things.jar(seed), () => things.shards(seed)]));
const hides = thing(5.75, 3.05, 0.6, [things.hideRack, things.fallenHides]);
const weapons = thing(4.75, -1.05, 0.5, [things.weaponRack, things.scatteredWeapons]);
const benches = [
  thing(4.42, 0.98, 0.4, [things.bench, things.brokenBench], 0.15),
  thing(5.8, 0.98, 0.4, [things.bench, things.brokenBench], -0.15),
];
const totems = [
  thing(2.98, -3.1, 0.5, [
    (front) => things.totem(1.3, 1, front),
    () => things.fallenTotem(1.3, 1),
  ]),
  thing(2.98, 3.1, 0.5, [(front) => things.totem(1.3, 2, front), () => things.fallenTotem(1.3, 2)]),
  thing(8.3, -0.95, 0.5, [
    (front) => things.totem(1.5, 3, front),
    () => things.fallenTotem(1.5, 3),
  ]),
];
const torches = [
  thing(3.95, -0.72, 0.35, [things.torch, things.fallenTorch]),
  thing(3.8, 0.75, 0.35, [things.torch, things.fallenTorch]),
  thing(7.7, 0.75, 0.35, [things.torch, things.fallenTorch]),
];
const cart = thing(6.75, 1.05, 0.6, [things.cart, things.brokenCart], 0.2);
const storehouse = thing(8.75, -2.1, 0.9, [things.storehouse, things.fallenStorehouse], -0.4);

/** What keeps dinos out. */
export const wall: readonly Breakable[] = [...fence, theGate];
/** What each kind of dino goes for, in the order in which it takes things that are equally whole. */
export const favorites: Readonly<Record<Favorite, readonly Breakable[]>> = {
  food: takeTurns(allBaskets, [campfire, fish], jars),
  posts: takeTurns(fence, [weapons, theGate, hides], totems, torches, benches),
  homes: takeTurns(allHuts, [cart, storehouse]),
};
/** Everything that can break. The kinds take turns, so that no part of the village falls first. */
export const breakables = takeTurns(...Object.values(favorites));

/** One from each list, then the next one from each, until all are used up. */
function takeTurns<Item>(...lists: readonly (readonly Item[])[]): Item[] {
  const longest = Math.max(...lists.map(({ length }) => length));
  return Array.from({ length: longest }, (_, i) =>
    lists.flatMap((list) => list.slice(i, i + 1)),
  ).flat();
}

/** A few sharpened posts and their rail. Sections count from the gate, to the side of `flank`. */
function fenceSection(section: number, flank: 1 | -1): Breakable {
  const x = VILLAGE.near;
  const posts = Array.from({ length: POSTS }, (_, i) => {
    const place = section * POSTS + i + 1;
    return {
      z: flank * (GATE + 0.05 + POST_SPACING * place),
      height: 0.55 + rand(place, flank + 2, 4) * 0.2,
      lean: (rand(place, flank, 9) - 0.5) * 0.08,
      wood: place % 3 ? colors.wood : 0x9b6a3d,
    };
  });
  const middle = posts[1]?.z ?? 0;
  const half = (POST_SPACING * POSTS) / 2;
  const whole = () => {
    const kit = new Kit();
    for (const [i, { z, height, lean, wood }] of posts.entries()) {
      kit.log([x, 0, z], [x + lean, height, z + lean], 0.1, wood, { r2: 0.09 });
      kit.cone([x + lean, height, z + lean], 0.092, 0.2, colors.cut, undefined, 7);
      if (i === section % POSTS) kit.winding([x, 0.3, z], [x, 0.43, z], 0.12);
    }
    const [a, b]: [Triple, Triple] = [
      [x + 0.1, 0.36, middle - half],
      [x + 0.1, 0.36, middle + half],
    ];
    return kit.log(a, b, 0.04, colors.darkWood, { sides: 5 });
  };
  const broken = () => {
    const kit = new Kit();
    for (const [i, { z, height, wood }] of posts.entries()) {
      stump(kit, x, z, 0.1 + 0.12 * rand(i, section, 6), 0.1, wood);
      if (i !== 1) lying(kit, x + 0.38, z, height, 0.09, rand(i, section, flank + 7) * 2 - 1);
    }
    return kit.box([0.06, 0.06, half * 1.8], [x + 0.1, 0.13, middle], colors.darkWood, [
      0.3 * flank,
      0,
      0,
    ]);
  };
  const from = { x: x + 0.25, z: middle - flank * 0.7 };
  return { x, z: middle, size: 0.5, from, states: [whole, broken] };
}

/** Thick posts with tusks and torches, and a skull and banners on the beam. */
function gate(stands: boolean): Kit {
  const kit = new Kit();
  const x = VILLAGE.near;
  if (!stands) {
    stump(kit, x, -GATE, 0.75, 0.14);
    stump(kit, x, GATE, 0.3, 0.14);
    // The beam lies beside the road, so that dinos do not walk through it.
    const beam = { cap: colors.cut };
    kit.log([x + 0.25, 0.09, -GATE], [x + 2.4, 0.09, -GATE - 0.15], 0.09, colors.darkWood, beam);
    lying(kit, x + 0.75, GATE + 0.05, 1, 0.12, 0.15);
    skull(kit, [x + 1.1, 0.16, -GATE + 0.32]);
    return kit;
  }
  for (const side of [-1, 1]) {
    const z = side * GATE;
    kit.rock([x, 0.04, z], 0.24, colors.stone, { seed: 4 + side, flat: 0.7, moss: 0.75 });
    kit.log([x, 0, z], [x, 1.38, z], 0.14, colors.wood, { cap: colors.cut, r2: 0.12, sides: 8 });
    kit.winding([x, 1.05, z], [x, 1.3, z], 0.155, 4);
    kit.winding([x, 0.55, z], [x, 0.67, z], 0.155, 2, colors.red);
    const tusk: Triple[] = [
      [x - 0.12, 0.5, z],
      [x - 0.45, 0.65, z * 1.05],
      [x - 0.5, 1.1, z * 0.97],
    ];
    kit.bend(tusk, (t) => 0.07 * (1 - 0.8 * t), colors.bone);
    kit.log([x, 1.35, z], [x, 1.55, z], 0.035, colors.darkWood);
    flame(kit, [x, 1.53, z], 0.27);
    const [paint, hang] = [side > 0 ? colors.red : colors.teal, z * 0.62];
    kit.box([0.03, 0.26, 0.24], [x + 0.08, 1.02, hang], paint);
    kit.box([0.034, 0.05, 0.24], [x + 0.08, 0.95, hang], colors.cream);
  }
  kit.log([x, 1.2, -1.3], [x, 1.2, 1.3], 0.09, colors.darkWood, { cap: colors.cut });
  return skull(kit, [x, 1.35, 0]);
}

/** Of a horned dino, looking away from the village. */
function skull(kit: Kit, [x, y, z]: Triple): Kit {
  kit.ball([x - 0.06, y, z], 0.2, colors.bone, [1, 0.85, 1]);
  kit.ball([x - 0.2, y - 0.09, z], 0.13, colors.bone, [1.2, 0.75, 1]);
  for (const side of [-1, 1]) {
    kit.ball([x - 0.17, y + 0.05, z + side * 0.1], 0.05, 0x3b2a20, [1, 1, 1], 0);
    const horn: Triple[] = [
      [x, y + 0.06, z + side * 0.14],
      [x, y + 0.15, z + side * 0.32],
      [x + 0.02, y + 0.36, z + side * 0.34],
    ];
    kit.bend(horn, (t) => 0.05 * (1 - 0.85 * t), colors.bone, 5);
  }
  return kit;
}

/** The cooking fire, with meat above it. */
function fire(burns: boolean): Kit {
  const kit = new Kit();
  const { x, z } = campfire;
  for (let i = 0; i < 10; i++) {
    const reach = burns ? 0.36 : 0.3 + 0.1 * (i % 3);
    const at: Triple = [x + cos((i / 5) * PI) * reach, 0.05, z + sin((i / 5) * PI) * reach];
    kit.rock(at, 0.1, i % 2 ? colors.stone : colors.darkStone, { seed: i });
  }
  for (let i = 0; i < 4; i++) {
    const [c, s] = [cos((i * PI) / 2), sin((i * PI) / 2)];
    const top: Triple = burns ? [x, 0.16, z] : [x - c * 0.1, 0.05, z + s * 0.12];
    const wood = burns ? colors.darkWood : DARK;
    kit.log([x + c * 0.25, 0.04, z + s * 0.25], top, 0.045, wood, { sides: 5 });
  }
  if (!burns) {
    kit.disc([x, 0.015, z], 0.3, DARK);
    kit.log([x - 0.6, 0.03, z + 0.3], [x + 0.3, 0.03, z + 0.65], 0.022, colors.paleWood);
    return kit.log([x + 0.45, 0.03, z - 0.5], [x + 0.6, 0.03, z + 0.2], 0.03, colors.wood);
  }
  kit.cone([x, 0.08, z], 0.17, 0.5, FLAMES[0]);
  kit.cone([x + 0.09, 0.08, z + 0.06], 0.11, 0.36, FLAMES[1], undefined, 5);
  kit.cone([x - 0.05, 0.08, z + 0.11], 0.09, 0.28, FLAMES[2], undefined, 5);
  for (const end of [-1, 1]) {
    for (const lean of [-0.1, 0.1]) {
      const foot: Triple = [x + lean, 0, z + end * 0.5];
      kit.log(foot, [x - lean * 0.6, 0.75, z + end * 0.46], 0.03, colors.wood);
    }
  }
  kit.log([x, 0.68, z - 0.6], [x, 0.68, z + 0.6], 0.022, colors.paleWood);
  return meat(kit, [x, 0.68, z]);
}

function meat(kit: Kit, [x, y, z]: Triple): Kit {
  kit.ball([x, y, z], 0.15, 0xa8512f, [0.85, 0.85, 1.3]);
  kit.log([x, y, z + 0.15], [x, y, z + 0.32], 0.035, colors.bone);
  return kit.ball([x, y, z + 0.33], 0.05, colors.bone, [1, 1, 1], 0);
}

function basket(x: number, z: number, fruit: number): Kit {
  const kit = woven(new Kit(), new Matrix4().setPosition(x, 0, z));
  for (let i = 0; i < 8; i++) {
    const [turn, far] = [i * 2.4, 0.045 * i ** 0.6];
    const at: Triple = [x + cos(turn) * far, 0.36 - i * 0.012, z + sin(turn) * far];
    kit.ball(at, 0.075, fruit, [1, 1, 1], 0);
  }
  return kit;
}

/** An empty basket, woven in bands. */
function woven(kit: Kit, place: Matrix4): Kit {
  const empty = new Kit();
  for (let i = 0; i < 4; i++) {
    const [low, r] = [i * 0.065, 0.17 + i * 0.02];
    const band = { sides: 10, r2: r + 0.015, cap: DARK };
    empty.log([0, low, 0], [0, low + 0.065, 0], r, i % 2 ? colors.hide : 0xa87c4c, band);
  }
  empty.ring([0, 0.27, 0], 0.235, 0.025, colors.rope);
  return kit.join(empty, place);
}

function crumbs(x: number, z: number, fruit: number): Kit {
  return new Kit()
    .ball([x, 0.03, z], 0.075, fruit, [1, 0.4, 1], 0)
    .ball([x + 0.25, 0.03, z + 0.12], 0.075, fruit, [1, 0.4, 1], 0)
    .ball([x + 0.1, 0.05, z - 0.15], 0.06, fruit, [1, 1, 1], 0);
}

/** Lying on its side and empty, with trampled fruit in front of it. */
function spilledBasket(x: number, z: number, fruit: number): Kit {
  const place = new Matrix4().makeRotationY(-0.5).multiply(new Matrix4().makeRotationZ(-PI / 2));
  const kit = woven(new Kit(), place.setPosition(x - 0.12, 0.21, z - 0.08));
  return kit.join(crumbs(x + 0.32, z + 0.12, fruit), new Matrix4());
}

export function villager(clothes: number): Part[] {
  return [
    [new CylinderGeometry(0.09, 0.16, 0.36, 6).translate(0, 0.18, 0), clothes],
    [new IcosahedronGeometry(0.12, 1).translate(0, 0.46, 0), 0xc98d62],
    [new IcosahedronGeometry(0.115, 0).translate(-0.03, 0.53, -0.03), DARK],
  ];
}
