// Prototype option D: the real maps of the levels, small, as floating rocks joined by rope bridges.
import { Group, type Mesh, MeshBasicMaterial, type Object3D, Vector3 } from 'three';
import { levels } from '../data/levels';
import { rand } from '../render/noise';
import { themeLook } from '../render/themes';
import type { PlantKind } from '../render/themes/jungle/jungleLayout';
import { colors, Kit } from '../render/towers/kit';
import type { MapDef } from '../sim/types';
import { bounce, ease, Flag, Grove, ground, kitMesh, Mist, village, type WorldMap } from './kit';

const SCALE = 0.235;
const spots = [[-5.9, -2.3], [-3.5, 1.7], [0.2, -1.8], [3.7, 1.6], [6.8, -1.9]] as const;
const HOME = [-9.3, 0.6] as const;
const EDGE = 1.5;

export function boardsMap(): WorldMap {
  const root = new Group();
  const maps = levels.map(({ map }) => map);
  const homes = spots.map(([r, u]) => ground(r, u));
  const boards = maps.map((map, i) => {
    const model = board(map, i);
    root.add(model);
    return model;
  });
  const flags = maps.map((map, i) => {
    const flag = new Flag(0.95);
    // On the corner that is furthest right on the screen.
    flag.model.position.set(((map.width + EDGE) / 2) * SCALE - 0.1, 0, (-(map.height + EDGE) / 2) * SCALE + 0.1);
    boards[i]?.add(flag.model);
    return flag;
  });
  const mists = maps.map((_, i) => {
    const mist = new Mist(i + 1, 2.2, 24);
    mist.model.position.copy(homes[i] as Vector3);
    root.add(mist.model);
    return mist;
  });

  const home = new Group().add(village(), rockBelow(3.4, 3.4, 9));
  home.position.copy(ground(...HOME));
  root.add(home);

  const corner = (i: number, r: number, u: number) => (homes[i] as Vector3).clone().add(ground(r, u));
  const bridges = [
    bridge(home.position.clone().add(ground(1.2, -0.95)), corner(0, -1.75, 0.35)),
    bridge(corner(0, 0.6, 1), corner(1, -0.2, -1.4)),
    bridge(corner(1, 1.9, -0.5), corner(2, -1.2, 1)),
    bridge(corner(2, 1.4, 1), corner(3, -1.1, -1)),
    bridge(corner(3, 1.1, -1.1), corner(4, -0.6, 1.1)),
  ];
  for (const { model } of bridges) root.add(model);

  const floor = canopy();
  root.add(floor);
  const clouds = Array.from({ length: 9 }, (_, i) => {
    const cloud = new Mist(i + 40, 1.5, 8);
    cloud.part(0, 0);
    root.add(cloud.model);
    return cloud.model;
  });

  const opened = maps.map(() => 0);
  return {
    root,
    background: 0xa9cfc4,
    width: 23.5,
    height: 12.6,
    labelAt(i) {
      const map = maps[i];
      const depth = map ? ((map.width + map.height) / 2) * SCALE * Math.SQRT1_2 * 0.577 : 1;
      return ground(spots[i]?.[0] ?? 0, (spots[i]?.[1] ?? 0) - depth - 0.2);
    },
    place(i, open, won) {
      opened[i] = open;
      flags[i]?.raise(won);
    },
    road: (i, share) => bridges[i + 1]?.show(share),
    tick(seconds) {
      for (const [i, model] of boards.entries()) {
        const open = opened[i] ?? 0;
        model.position.copy(homes[i] as Vector3);
        model.position.y = -1.6 * (1 - bounce(open)) + Math.sin(seconds * 0.7 + i * 2) * 0.05 * open;
        model.visible = open > 0;
        mists[i]?.part(open, seconds);
        flags[i]?.wave(seconds);
      }
      for (const [i, cloud] of clouds.entries()) {
        const r = ((i * 5.3 + seconds * 0.12) % 32) - 16;
        cloud.position.copy(ground(r, -7 + ((i * 3.7) % 12)));
        // Straight away from the camera, so it passes below the boards.
        cloud.position.add(new Vector3(-6, -6, -6));
      }
    },
  };
}

/** A level as it is in the game, on a floating rock with trees around the edge. */
function board(map: MapDef, seed: number): Group {
  const model = new Group();
  const small = new Group();
  const look = themeLook('jungle');
  small.add(look.createGround(map).model);
  for (const { def, tile } of map.obstacles ?? []) {
    const object: Object3D = look.createObstacle(def);
    object.position.set(tile.x + (def.width - 1) / 2, 0, tile.y + (def.depth - 1) / 2);
    small.add(object);
  }
  const grove = new Grove();
  const kinds: readonly PlantKind[] = ['kapok', 'tall', 'palm', 'kapok', 'blossom', 'treeFern'];
  const [w, h] = [map.width, map.height];
  const free = (x: number, z: number) =>
    !map.path.some((p, i) => (i === 0 || i === map.path.length - 1) && Math.hypot(p.x - x, p.y - z) < 2.2);
  let k = seed * 50;
  const plant = (x: number, z: number, behind: boolean) => {
    k++;
    const high = behind ? 3 + rand(k, 1, 3) * 2 : 1 + rand(k, 1, 3) * 0.5;
    const kind = behind ? (kinds[Math.floor(rand(k, 2, 3) * kinds.length)] ?? 'kapok') : k % 2 ? 'bigLeaf' : 'fern';
    if (free(x, z)) grove.add(kind, new Vector3(x, 0, z), high, k);
  };
  for (let x = -1; x <= w; x += 1.6) {
    plant(x, -1.15, true);
    plant(x, h + 0.1, false);
  }
  for (let z = 0.6; z <= h; z += 1.6) {
    plant(-1.15, z, true);
    plant(w + 0.1, z, false);
  }
  small.add(grove.build());
  small.scale.setScalar(SCALE);
  small.position.set((-(w - 1) / 2) * SCALE, 0, (-(h - 1) / 2) * SCALE);
  return model.add(small, rockBelow((w + 2 * EDGE) * SCALE, (h + 2 * EDGE) * SCALE, seed));
}

/** A slab of grass on rock that gets narrower downwards. */
function rockBelow(width: number, depth: number, seed: number): Mesh {
  const kit = new Kit();
  const rings = [[1, 0], [1.02, 0.16], [0.9, 0.5], [0.62, 1.15], [0.3, 1.75], [0.05, 2.2]] as const;
  const at = (ring: number, side: number): [number, number, number] => {
    const turn = ((side % 16) / 16) * 2 * Math.PI;
    const [share, down] = rings[ring] ?? rings[0];
    const [c, s] = [Math.cos(turn), Math.sin(turn)];
    // A rectangle with round corners.
    const out = 1 / (Math.abs(c) ** 6 + Math.abs(s) ** 6) ** (1 / 6);
    const rough = ring < 2 ? 1 : 0.86 + 0.28 * rand(side % 16, ring, seed + 70);
    return [c * out * share * rough * (width / 2), -0.01 - down * rough, s * out * share * rough * (depth / 2)];
  };
  const tones = [0x7fae52, 0x9b7748, 0x8c6a43, 0x877a6b, 0x776c60];
  for (let ring = 0; ring + 1 < rings.length; ring++) {
    for (let side = 0; side < 16; side++) {
      const [a, b, c, d] = [at(ring, side), at(ring, side + 1), at(ring + 1, side + 1), at(ring + 1, side)];
      kit.face([a, b, c, d], tones[ring] ?? 0x776c60);
    }
  }
  for (let side = 0; side < 16; side++) kit.face([[0, -0.01, 0], at(0, side + 1), at(0, side)], 0x79a84f);
  return kitMesh(kit);
}

/** Planks between two ropes. They are laid one after the other. */
function bridge(from: Vector3, to: Vector3) {
  const model = new Group();
  const count = Math.max(6, Math.round(from.distanceTo(to) / 0.17));
  const along = to.clone().sub(from).normalize();
  const across = new Vector3(-along.z, 0, along.x).multiplyScalar(0.22);
  const point = (t: number) => {
    const p = from.clone().lerp(to, t);
    p.y -= Math.sin(Math.PI * t) * 0.3;
    return p;
  };
  const planks = Array.from({ length: count }, (_, i) => {
    const [a, b] = [point(i / count), point((i + 1) / count)];
    const middle = a.clone().lerp(b, 0.5);
    const kit = new Kit().box([0.12, 0.04, 0.5], [0, 0, 0], i % 2 ? colors.paleWood : colors.wood, [0, Math.atan2(-along.z, along.x), 0]);
    for (const side of [-1, 1]) {
      const shift = across.clone().multiplyScalar(side).setY(0.26);
      const [start, end] = [a, b].map((p) => p.clone().sub(middle).add(shift).toArray());
      if (start && end) kit.log(start, end, 0.022, colors.rope, { sides: 4 });
      if (i % 3 === 0 && start) kit.log([start[0], start[1] - 0.26, start[2]], start, 0.025, colors.darkWood, { sides: 4 });
    }
    const mesh = kitMesh(kit);
    mesh.position.copy(middle);
    model.add(mesh);
    return { mesh, y: middle.y };
  });
  return {
    model,
    show(share: number) {
      for (const [i, { mesh, y }] of planks.entries()) {
        const t = ease((share * (count + 4) - i) / 4);
        mesh.visible = t > 0;
        mesh.position.y = y + (1 - t) * 0.7;
      }
    },
  };
}

/** Treetops far below, pale with distance. */
function canopy(): Mesh {
  const grove = new Grove();
  for (let i = 0; i < 420; i++) {
    const p = ground((rand(i, 1, 60) - 0.5) * 30, (rand(i, 2, 60) - 0.5) * 18).add(new Vector3(-9, -9, -9));
    grove.add(i % 4 ? 'kapok' : 'tall', p, 2.2 + rand(i, 3, 60), i);
  }
  const mesh = grove.build(new MeshBasicMaterial({ vertexColors: true }));
  const tint = mesh.geometry.getAttribute('color');
  // Towards the colour of the mist.
  for (let i = 0; i < tint.count; i++) {
    tint.setXYZ(i, tint.getX(i) * 0.35 + 0.23, tint.getY(i) * 0.35 + 0.4, tint.getZ(i) * 0.35 + 0.34);
  }
  return mesh;
}
