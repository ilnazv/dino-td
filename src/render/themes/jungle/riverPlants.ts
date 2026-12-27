import { Vector3 } from 'three';
import { rand } from '../../noise';
import { type Foliage, type Species, tones } from './foliage';
import type { RiverKind } from './jungleLayout';

const { PI, cos, sin, sqrt } = Math;

/** Plants that grow only near the river. */
export const riverPlants: Readonly<Record<RiverKind, Species>> = {
  reeds: { dark: 0.75, grow: reeds },
  horsetail: { dark: 0.7, grow: horsetail },
  cycad: { dark: 0.6, grow: cycad },
};

/** Thin leaves, with brown heads on some stalks. */
function reeds(plant: Foliage, seed: number): void {
  for (let i = 0; i < 15; i++) {
    const [turn, far] = [i * 2.4 + seed, 0.13 * sqrt(i)];
    const [x, z] = [cos(turn) * far, sin(turn) * far];
    const high = 0.75 + rand(i, 1, seed) * 0.6;
    const lean = (rand(i, 2, seed) - 0.5) * 0.3;
    const tip = new Vector3(x + lean, high, z - lean);
    const color = i % 2 ? 0x79b356 : 0x5a9a48;
    plant.leaf(new Vector3(x - 0.05, 0, z + 0.05), new Vector3(x + 0.05, 0, z - 0.05), tip, color);
    if (i % 3) continue;
    plant.solid.log([x, 0, z], [x, high + 0.1, z], 0.015, 0x5a9a48, { sides: 3 });
    plant.solid.log([x, high, z], [x, high + 0.27, z], 0.05, 0x7a4a2c, { sides: 5 });
  }
}

/** Jointed stalks with a ring of needles at each joint. */
function horsetail(plant: Foliage, seed: number): void {
  const joints = 6;
  for (let i = 0; i < 6; i++) {
    const [turn, far] = [i * 2.4 + seed, 0.19 * sqrt(i)];
    const [x, z] = [cos(turn) * far, sin(turn) * far];
    const high = 1 + rand(i, 1, seed) * 0.85;
    for (let k = 0; k < joints; k++) {
      const [low, top] = [(high * k) / joints, (high * (k + 1)) / joints];
      const green = k % 2 ? 0x6fa650 : 0x86bb5c;
      plant.solid.log([x, low, z], [x, top - 0.015, z], 0.036 - k * 0.003, green, { sides: 4 });
      for (let q = 0; k > 1 && q < 6; q++) {
        const angle = (q / 6) * 2 * PI + k;
        const long = 0.27 * (1.2 - k / joints);
        const [c, s] = [cos(angle), sin(angle)];
        const tip = new Vector3(x + c * long, low + long * 0.75, z + s * long);
        const foot = (side: number) => new Vector3(x - s * side, low, z + c * side);
        plant.leaf(foot(0.015), foot(-0.015), tip, q % 2 ? 0x9dcc62 : 0x74b04f);
      }
    }
    plant.solid.cone([x, high, z], 0.035, 0.13, 0xc9a35a, undefined, 5);
  }
}

/** A short scaly trunk with stiff leaves around an orange cone. */
function cycad(plant: Foliage, seed: number): void {
  plant.solid.log([0, 0, 0], [0, 0.38, 0], 0.24, 0x7a5c3d, { r2: 0.14, sides: 9 });
  for (let i = 0; i < 11; i++) {
    const shape = { rise: 0.75, droop: 0.85, gap: 0.7 };
    plant.frond([0, 0.36, 0], (i / 11) * 2 * PI + seed, 0.95, 0.15, tones.fresh, shape);
  }
  plant.solid.ball([0, 0.54, 0], 0.12, 0xe58a32, [1, 1.6, 1], 1);
}
