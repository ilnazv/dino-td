// Prototype option B: an island with a volcano, and the levels on the way up.
import { BufferGeometry, Color, Float32BufferAttribute, Group, IcosahedronGeometry, Mesh, MeshBasicMaterial, MeshLambertMaterial, Vector3 } from 'three';
import { mix, patches, rand, smooth } from '../render/noise';
import { Kit } from '../render/towers/kit';
import { createPainting, fill, layDown, toTexture } from '../render/themes/jungle/painting';
import type { PlantKind } from '../render/themes/jungle/jungleLayout';
import { bounce, curve, Flag, Grove, ground, kitMesh, landmark, Mist, onScreen, Smoke, village, type WorldMap } from './kit';

/** Right and up on the screen if the ground were flat, and height. */
const spots = [[-4.1, -2.9, 0.5], [-3.1, 0.75, 0.8], [0.9, -1.9, 0.9], [5.1, -2.2, 0.9], [5.8, 0.6, 1.9]] as const;
const HOME = [-7.6, -0.9, 0.45] as const;
const PEAK = [2.4, 1.2] as const;
const AREA = { left: -18, right: 18, top: -18, bottom: 18 };
const FLAT = 0.57735;

export function islandMap(): WorldMap {
  const root = new Group();
  const all = [...spots, HOME];
  const flat = all.map(([r, u]) => ground(r, u));

  /** Above 0 on the island. */
  const inside = (x: number, z: number) => {
    const [r, u] = onScreen(x, z);
    return 1 - Math.hypot(r / 9.7, (u + 0.75) / 4.5) + (patches(x * 0.5, z * 0.5, 3) - 0.5) * 0.36;
  };
  const height = (x: number, z: number) => {
    const inland = inside(x, z);
    if (inland < -0.12) return -0.6;
    const [r, u] = onScreen(x, z);
    const far = Math.hypot(r - PEAK[0], (u - PEAK[1]) / FLAT);
    const cone = 4.1 * Math.max(0, 1 - far / 3.6) ** 1.25;
    const crater = far < 0.75 ? 0.75 * smooth(0.75, 0.2, far) : 0;
    let y = mix(-0.4, 0.45, smooth(-0.1, 0.1, inland));
    y += smooth(0.12, 0.5, inland) * (0.3 + patches(x * 0.4, z * 0.4, 8) * 0.7) + cone - crater;
    for (const [i, spot] of flat.entries()) {
      const near = smooth(2.7, 1.55, Math.hypot(spot.x - 0.8 - x, spot.z - 0.8 - z));
      y = mix(y, all[i]?.[2] ?? 0, near);
    }
    return y;
  };
  const onLand = (r: number, u: number) => {
    const p = ground(r, u);
    p.y = height(p.x, p.z);
    return p;
  };
  root.add(land(height, inside), sea(inside));

  const stops = spots.map(([r, u]) => onLand(r, u));
  const between: readonly (readonly (readonly [number, number])[])[] = [
    [[-6.6, -2], [-5.6, -2.6]],
    [[-2, -2.9], [-1.2, -1.5], [-1.9, -0.3]],
    [[-1.6, 0.1], [-0.7, -1.2]],
    [[2.2, -2.9], [3.7, -3]],
    [[7.3, -1.9], [7.6, -0.6]],
  ];
  const paths = between.map((middle, i) => {
    const [a, b] = [i === 0 ? HOME : (spots[i - 1] ?? HOME), spots[i] ?? HOME];
    const line = curve([[a[0], a[1]], ...middle, [b[0], b[1]]].map(([r = 0, u = 0]) => ground(r, u)));
    return steps(line.getSpacedPoints(Math.round(line.getLength() / 0.42)).slice(1, -1), height, root);
  });

  const flags = spots.map(() => new Flag());
  const mists = spots.map((_, i) => new Mist(i + 1, 1.7, 18));
  for (const [i, spot] of flat.entries()) {
    const middle = new Vector3(spot.x - 1, all[i]?.[2] ?? 0, spot.z - 1);
    const model = i < 5 ? landmark(i) : village();
    model.position.copy(middle);
    model.scale.setScalar(0.92);
    root.add(model);
    const [flag, mist] = [flags[i], mists[i]];
    if (!flag || !mist) continue;
    flag.model.position.copy(middle).add(new Vector3(1.55, 0, -0.45));
    mist.model.position.copy(middle);
    root.add(flag.model, mist.model);
  }
  root.add(woods(height, inside, flat, paths.flatMap(({ points }) => points)));

  const lava = new Mesh(new IcosahedronGeometry(0.62, 1), new MeshBasicMaterial({ color: 0xff7a2a }));
  const top = ground(...PEAK);
  lava.position.set(top.x, height(top.x, top.z) - 0.12, top.z);
  lava.scale.y = 0.35;
  const smoke = new Smoke(0.42, 2.4, 0xd8d3cc);
  smoke.model.position.copy(lava.position);
  root.add(lava, smoke.model);

  const opened = spots.map(() => 0);
  return {
    root,
    background: 0x2f8fae,
    width: 21,
    height: 12.4,
    labelAt: (i) => (stops[i] as Vector3).clone(),
    place(i, open, won) {
      opened[i] = open;
      flags[i]?.raise(won);
    },
    road: (i, share) => paths[i + 1]?.show(share),
    tick(seconds) {
      smoke.tick(seconds);
      const glow = 0.85 + 0.15 * Math.sin(seconds * 2);
      (lava.material as MeshBasicMaterial).color.setRGB(1, 0.24 * glow, 0.03);
      for (const [i, mist] of mists.entries()) mist.part(opened[i] ?? 0, seconds);
      for (const flag of flags) flag.wave(seconds);
    },
  };
}

/** Flat stones that pop up one after the other. */
function steps(points: readonly Vector3[], height: (x: number, z: number) => number, root: Group) {
  const stones = points.map((p, i) => {
    const mesh = kitMesh(new Kit().rock([0, 0, 0], 0.17, 0xf6e7bd, { seed: i + 1, flat: 0.55 }));
    mesh.position.set(p.x, height(p.x, p.z) + 0.05, p.z);
    root.add(mesh);
    return mesh;
  });
  return {
    points,
    show(share: number) {
      for (const [i, stone] of stones.entries()) {
        const t = share * (stones.length + 3) - i;
        stone.visible = t > 0;
        stone.scale.setScalar(Math.max(0.01, bounce(t / 3)));
      }
    },
  };
}

function land(height: (x: number, z: number) => number, inside: (x: number, z: number) => number): Mesh {
  const [positions, tints]: [number[], number[]] = [[], []];
  const STEP = 0.42;
  const corner = (i: number, k: number) => {
    const x = (i + (rand(i, k, 1) - 0.5) * 0.5) * STEP;
    const z = (k + (rand(i, k, 2) - 0.5) * 0.5) * STEP;
    return new Vector3(x, height(x, z), z);
  };
  const facet = (a: Vector3, b: Vector3, c: Vector3, seed: number) => {
    const normal = b.clone().sub(a).cross(c.clone().sub(a)).normalize();
    const y = (a.y + b.y + c.y) / 3;
    if (y < -0.5) return;
    const inland = inside((a.x + b.x + c.x) / 3, (a.z + b.z + c.z) / 3);
    const grass = [0x7fae52, 0x8dba5c, 0x74a34b, 0x9cc266][seed % 4] ?? 0;
    const color = new Color(
      inland < 0.09 ? (seed % 2 ? 0xf0dca4 : 0xe8d196)
      : y > 3.3 ? (seed % 2 ? 0x5b4a48 : 0x6a5550)
      : normal.y < 0.74 ? (seed % 2 ? 0x8f7f6c : 0x9c8b74)
      : grass,
    );
    for (const p of [a, b, c]) {
      positions.push(p.x, p.y, p.z);
      tints.push(color.r, color.g, color.b);
    }
  };
  for (let i = -42; i < 42; i++) {
    for (let k = -42; k < 42; k++) {
      const [a, b, c, d] = [corner(i, k), corner(i, k + 1), corner(i + 1, k), corner(i + 1, k + 1)];
      facet(a, b, c, Math.floor(rand(i, k, 5) * 8));
      facet(c, b, d, Math.floor(rand(i, k, 6) * 8));
    }
  }
  const shape = new BufferGeometry()
    .setAttribute('position', new Float32BufferAttribute(positions, 3))
    .setAttribute('color', new Float32BufferAttribute(tints, 3));
  shape.computeVertexNormals();
  const mesh = new Mesh(shape, new MeshLambertMaterial({ vertexColors: true, flatShading: true }));
  mesh.receiveShadow = mesh.castShadow = true;
  return mesh;
}

/** Water that is lighter near the beach, with lines of foam. */
function sea(inside: (x: number, z: number) => number): Mesh {
  const painting = createPainting(AREA, 40);
  const [deep, shallow, foam] = [[47, 143, 174], [104, 205, 205], [236, 250, 244]] as const;
  if (painting) {
    fill(painting, AREA, 24, (x, y) => {
      const out = -inside(x, y);
      const near = smooth(0.42, 0.02, out);
      const wave = Math.max(smooth(0.02, 0, Math.abs(out - 0.1)), 0.6 * smooth(0.014, 0, Math.abs(out - 0.2)));
      const ripple = patches(x * 0.8 + y * 0.8, (x - y) * 0.25, 5) > 0.64 ? 0.12 : 0;
      const at = (k: 0 | 1 | 2) => mix(mix(deep[k], shallow[k], near), foam[k], Math.max(wave, ripple));
      return [at(0), at(1), at(2), 255];
    });
  }
  const mesh = layDown(AREA, AREA, new MeshBasicMaterial({ map: toTexture(painting) }));
  mesh.position.y = 0;
  return mesh;
}

const TREES: readonly PlantKind[] = ['palm', 'kapok', 'treeFern', 'kapok', 'blossom', 'tall'];

function woods(
  height: (x: number, z: number) => number,
  inside: (x: number, z: number) => number,
  places: readonly Vector3[],
  road: readonly Vector3[],
) {
  const grove = new Grove();
  const seen = (p: Vector3) => onScreen(p.x, p.z, height(p.x, p.z));
  const roadSeen = road.map(seen);
  const placesSeen = places.map((p) => seen(new Vector3(p.x - 1, 0, p.z - 1)));
  for (let i = 0; i < 1500; i++) {
    const p = ground((rand(i, 1, 12) - 0.5) * 20, (rand(i, 2, 12) - 0.55) * 11);
    const inland = inside(p.x, p.z);
    p.y = height(p.x, p.z);
    if (inland < 0.06 || p.y > 2.4) continue;
    const steep = Math.abs(height(p.x + 0.4, p.z) - p.y) + Math.abs(height(p.x, p.z + 0.4) - p.y);
    if (steep > 0.5) continue;
    const beach = inland < 0.13;
    const low = i % 3 === 0;
    const kind = low ? (i % 2 ? 'fern' : 'bigLeaf') : beach ? 'palm' : (TREES[i % TREES.length] ?? 'palm');
    const high = low ? 0.45 : 0.95 + rand(i, 4, 12) * 0.75;
    const [r, u] = onScreen(p.x, p.z, p.y);
    const wide = low ? 0.4 : high / 1.8;
    const hides = ([x, y]: readonly [number, number], side: number, below: number, up: number) =>
      Math.abs(x - r) < wide + side && y > u - below && y < u + high * 0.8 + wide * 0.4 + up;
    if (roadSeen.some((s) => hides(s, 0.15, 0.3, 0.1))) continue;
    if (placesSeen.some((s) => hides(s, 1.4, 1.2, 0.8))) continue;
    grove.add(kind, p, high, i);
  }
  return grove.build();
}
