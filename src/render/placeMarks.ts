import { Group, IcosahedronGeometry, Mesh, MeshLambertMaterial, MeshStandardMaterial } from 'three';
import { rand } from './noise';
import { colors, Kit } from './towers/kit';

/** What shows how far the player is, at the places on the map of levels. */

const matte = new MeshStandardMaterial({ vertexColors: true, flatShading: true });
const cloudy = new MeshLambertMaterial({ color: 0xf1f6ee, emissive: 0x6d7f78, flatShading: true });
const PUFFS = 20;
/** Tiles from the middle to the outermost cloud. */
const SPREAD = 1.9;

/** A flag for a level that is won. Its cloth faces the camera. */
export function createFlag(): Mesh {
  const kit = new Kit()
    .log([0, 0, 0], [0, 1.5, 0], 0.045, colors.wood, { cap: colors.cut })
    .ball([0, 1.55, 0], 0.08, colors.yellow)
    .rock([0, 0, 0], 0.17, colors.stone, { flat: 0.6 })
    .face(
      [
        [0, 1.46, 0],
        [0, 0.94, 0],
        [0.42, 1.36, -0.42],
      ],
      colors.red,
    )
    .ball([0.13, 1.26, -0.1], 0.08, colors.cream, [1, 1, 1], 0);
  const flag = new Mesh(kit.build(), matte);
  flag.castShadow = true;
  return flag;
}

/** Clouds that hide a place that is still locked. Each seed gives others. */
export function createClouds(seed: number): Group {
  const clouds = new Group();
  const shape = new IcosahedronGeometry(1, 1);
  for (let i = 0; i < PUFFS; i++) {
    const [turn, share] = [i * 2.4 + seed, Math.sqrt(i / PUFFS)];
    const puff = new Mesh(shape, cloudy);
    const high = 0.35 + rand(i, 1, seed) * 0.5 + (1 - share) * 0.6;
    puff.position.set(Math.cos(turn) * share * SPREAD, high, Math.sin(turn) * share * SPREAD);
    puff.rotation.set(i, i * 2, 0);
    const size = 0.5 + rand(i, 2, seed) * 0.35;
    puff.scale.set(size, size * 0.75, size);
    clouds.add(puff);
  }
  return clouds;
}
