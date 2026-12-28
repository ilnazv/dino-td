import {
  CircleGeometry,
  Color,
  Group,
  InstancedMesh,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  MeshLambertMaterial,
  MeshStandardMaterial,
  Quaternion,
  Vector3,
} from 'three';
import { type Tunnel, tunnelsOf } from '../sim/dig';
import type { MapDef } from '../sim/types';
import { roadSpot } from './lanes';
import { EARTH } from './looseEarth';
import { rand } from './noise';
import { roundPuff } from './puffs';
import { createPainting, layDown, toTexture } from './themes/jungle/painting';

/** Above the painted ground, and below the markers for tiles. */
const HEIGHT = 0.008;
const PIXELS_PER_TILE = 64;
/** Tiles from the middle of the road that are soft. */
const HALF_WIDTH = 0.36;
/** Dabs of the brush and loose clods for each tile of it. */
const [DABS, CLODS] = [150, 9];
const SEED = 53;
/** The hole at each end: its size, and the clods around it. */
const [HOLE, RIM] = [0.23, 11];
const SPREAD = [
  'rgba(128, 74, 44, 0.16)',
  'rgba(98, 54, 32, 0.15)',
  'rgba(214, 150, 104, 0.6)',
] as const;

const clodMaterial = new MeshStandardMaterial({ flatShading: true });
const holeMaterial = new MeshBasicMaterial({ color: 0x3d1d12 });
const holeShape = new CircleGeometry(HOLE, 14).rotateX(-Math.PI / 2);
const up = new Vector3(0, 1, 0);

/**
 * Where dinos that dig go below: dark, loose earth on the road, with a hole at each end. It lies on the ground of any
 * theme.
 */
export function createSoftGround(map: MapDef): Group {
  const model = new Group();
  for (const tunnel of tunnelsOf(map)) {
    model.add(paint(map, tunnel), scatter(map, tunnel));
    for (const distance of [tunnel.starts, tunnel.ends]) {
      const { x, y } = roadSpot(map.path, distance, 0);
      const hole = new Mesh(holeShape, holeMaterial);
      hole.position.set(x, HEIGHT + 0.004, y);
      model.add(hole);
    }
  }
  return model;
}

/** Many soft dabs, which leave ragged edges. */
function paint({ path }: MapDef, { starts, ends }: Tunnel): Mesh {
  const spots = Array.from({ length: Math.round((ends - starts) * DABS) }, (_, i) => {
    const aside = (rand(i, 2, SEED) + rand(i, 3, SEED) - 1) * HALF_WIDTH;
    return roadSpot(path, starts + rand(i, 1, SEED) * (ends - starts), aside);
  });
  const [xs, ys] = [spots.map(({ x }) => x), spots.map(({ y }) => y)];
  const area = {
    left: Math.floor(Math.min(...xs) - 0.5),
    right: Math.ceil(Math.max(...xs) + 0.5),
    top: Math.floor(Math.min(...ys) - 0.5),
    bottom: Math.ceil(Math.max(...ys) + 0.5),
  };
  const painting = createPainting(area, PIXELS_PER_TILE);
  if (painting) {
    for (const [i, { x, y }] of spots.entries()) {
      // Small light crumbs lie on top of big dark patches.
      const isCrumb = i % 3 === 2;
      const size = (isCrumb ? 0.018 : 0.08) * (0.7 + 0.8 * rand(i, 4, SEED));
      painting.fillStyle = SPREAD[i % 3] ?? SPREAD[0];
      painting.beginPath();
      painting.ellipse(x, y, size * 1.4, size, i, 0, 2 * Math.PI);
      painting.fill();
    }
  }
  const material = new MeshLambertMaterial({
    map: toTexture(painting),
    transparent: true,
    depthWrite: false,
  });
  const patch = layDown(area, area, material);
  patch.position.y = HEIGHT;
  patch.receiveShadow = true;
  return patch;
}

/** Clods along both sides of it, and around its holes. */
function scatter({ path }: MapDef, { starts, ends }: Tunnel): InstancedMesh {
  const along = Math.round((ends - starts) * CLODS);
  const clods = new InstancedMesh(roundPuff, clodMaterial, along + 2 * RIM);
  clods.receiveShadow = true;
  clods.castShadow = true;
  clods.raycast = () => {};
  const [matrix, turn, color] = [new Matrix4(), new Quaternion(), new Color()];
  const put = (i: number, x: number, y: number, size: number) => {
    turn.setFromAxisAngle(up, i * 2.4);
    const at = new Vector3(x, size * 0.25, y);
    clods.setMatrixAt(i, matrix.compose(at, turn, new Vector3(size, size * 0.8, size)));
    clods.setColorAt(i, color.set(EARTH[i % EARTH.length] ?? EARTH[0]));
  };
  for (let i = 0; i < along; i++) {
    const side = i % 2 === 0 ? 1 : -1;
    const aside = side * HALF_WIDTH * (0.75 + 0.45 * rand(i, 6, SEED));
    const { x, y } = roadSpot(path, starts + (i + rand(i, 5, SEED)) / CLODS, aside);
    put(i, x, y, 0.03 + 0.04 * rand(i, 7, SEED));
  }
  [starts, ends].forEach((distance, k) => {
    const { x, y } = roadSpot(path, distance, 0);
    for (let i = 0; i < RIM; i++) {
      const angle = (i / RIM) * 2 * Math.PI;
      const out = HOLE * (1.05 + 0.25 * rand(i, k, SEED));
      const size = 0.06 + 0.045 * rand(i, 8 + k, SEED);
      put(along + k * RIM + i, x + Math.cos(angle) * out, y + Math.sin(angle) * out, size);
    }
  });
  return clods;
}
