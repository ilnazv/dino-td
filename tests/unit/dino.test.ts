import { Mesh, Vector3 } from 'three';
import { describe, expect, test } from 'vitest';
import { enemies } from '../../src/data/enemies';
import { DinoModel } from '../../src/render/dino';
import { dinoLook, dinoLooks } from '../../src/render/dinos';
import type { Leg } from '../../src/render/dinos/look';

const STEP = 0.005;
/** Every look of those in the data, and of one that has none. */
const all = [...enemies.map(({ id }) => id), 'unicorn'].flatMap((id) =>
  dinoLooks(id).map(({ name }) => ({ id, name })),
);

/** Moves a dino to where it is after walking some distance along +x. */
function walkTo(dino: DinoModel, distance: number): void {
  dino.model.position.x = distance;
  dino.walk(distance);
  dino.model.updateMatrixWorld(true);
}

const legsOf = (id: string, name: string) => dinoLook(id, name).build().legs;
/** Those that fly tuck their legs away. */
const walkers = all.filter(({ id, name }) => legsOf(id, name).length > 0);
const partsOf = (dino: DinoModel, name: string) => dino.model.getObjectsByProperty('name', name);

/** Where the tips of its toes are in the scene. */
function toesOf(dino: DinoModel, legs: readonly Leg[]): Vector3[] {
  return partsOf(dino, 'foot').map((foot, i) => {
    const [x = 0, y = 0] = legs[i]?.ankle ?? [];
    return foot.localToWorld(new Vector3(-x, -y, 0));
  });
}

/** Every corner of a part in the scene. */
function cornersOf(part: Mesh): Vector3[] {
  const position = part.geometry.getAttribute('position');
  return Array.from({ length: position.count }, (_, i) =>
    part.localToWorld(new Vector3().fromBufferAttribute(position, i)),
  );
}

function meshIn(part: { children: unknown[] } | undefined): Mesh {
  const mesh = part?.children[0];
  if (!(mesh instanceof Mesh)) throw new Error('A part is missing');
  return mesh;
}

describe.each(walkers)('a walking $id, $name', ({ id, name }) => {
  test('lifts every foot, and never slides one that is on the ground', () => {
    const dino = new DinoModel(id, name);
    const legs = legsOf(id, name);
    walkTo(dino, 0);
    let before = toesOf(dino, legs);
    const lifted = new Set<number>();
    let planted = 0;
    for (let distance = STEP; distance < 3; distance += STEP) {
      walkTo(dino, distance);
      const toes = toesOf(dino, legs);
      toes.forEach((toe, i) => {
        const last = before[i];
        if (!last) throw new Error('A foot went missing');
        expect(toe.y).toBeGreaterThan(-1e-6);
        if (toe.y > 0.03) lifted.add(i);
        if (toe.y > 1e-6 || last.y > 1e-6) return;
        planted++;
        expect(toe.x).toBeCloseTo(last.x, 5);
      });
      before = toes;
    }
    expect(lifted.size).toBe(before.length);
    expect(planted).toBeGreaterThan(100);
  });

  test.each([
    ['walks', Number.POSITIVE_INFINITY],
    ['flinches', 0.06],
  ])('keeps its feet above the ground and on its legs as it %s', (_, sinceHit) => {
    const dino = new DinoModel(id, name);
    dino.flinch(sinceHit);
    const legs = legsOf(id, name);
    let lowest = 0;
    let widest = 0;
    for (let distance = 0; distance < 2; distance += 0.02) {
      walkTo(dino, distance);
      const shins = partsOf(dino, 'shin');
      partsOf(dino, 'foot').forEach((foot, i) => {
        for (const { y } of cornersOf(meshIn(foot))) lowest = Math.min(lowest, y);
        const end = shins[i]?.localToWorld(new Vector3(0, -(legs[i]?.shin ?? 0), 0));
        widest = Math.max(widest, foot.getWorldPosition(new Vector3()).distanceTo(end ?? foot.up));
      });
    }
    expect(lowest).toBeGreaterThan(-1e-3);
    expect(widest).toBeLessThan(0.03);
  });

  test('bends its knees', () => {
    const dino = new DinoModel(id, name);
    const bends: number[] = [];
    for (let distance = 0; distance < 2; distance += 0.02) {
      dino.walk(distance);
      bends.push(Math.abs(partsOf(dino, 'shin')[0]?.rotation.z ?? 0));
    }
    expect(Math.max(...bends) - Math.min(...bends)).toBeGreaterThan(0.4);
  });
});
