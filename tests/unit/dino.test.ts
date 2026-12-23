import { Mesh, Vector3 } from 'three';
import { describe, expect, test } from 'vitest';
import { enemies } from '../../src/data/enemies';
import { DinoModel } from '../../src/render/dino';

const STEP = 0.005;

/** Where each foot is in the scene when a dino has walked some distance along +x. */
function feetAfter(dino: DinoModel, distance: number): Vector3[] {
  dino.model.position.x = distance;
  dino.walk(distance);
  dino.model.updateMatrixWorld(true);
  return dino.model
    .getObjectsByProperty('name', 'leg')
    .map((leg) => leg.localToWorld(new Vector3(0, -0.4, 0)));
}

describe.each(Object.values(enemies))('a walking $kind', ({ kind }) => {
  test('lifts every foot, and never slides one that is on the ground', () => {
    const dino = new DinoModel(kind);
    let before = feetAfter(dino, 0);
    const lifted = new Set<number>();
    let planted = 0;
    for (let distance = STEP; distance < 3; distance += STEP) {
      const feet = feetAfter(dino, distance);
      feet.forEach((foot, i) => {
        const last = before[i];
        if (!last) throw new Error('A foot went missing');
        expect(foot.y).toBeGreaterThan(-1e-6);
        if (foot.y > 0.03) lifted.add(i);
        if (foot.y > 1e-6 || last.y > 1e-6) return;
        planted++;
        expect(foot.x).toBeCloseTo(last.x, 5);
      });
      before = feet;
    }
    expect(lifted.size).toBe(before.length);
    expect(planted).toBeGreaterThan(100);
  });
});

test.each([
  ['walks', Number.POSITIVE_INFINITY],
  ['flinches', 0.06],
])('a triceratops keeps its legs from showing through its sides as it %s', (_, sinceHit) => {
  const dino = new DinoModel('triceratops');
  dino.flinch(sinceHit);
  const trunk = dino.model.children[0]?.children[0];
  const legs = dino.model.getObjectsByProperty('name', 'leg').map(({ children }) => children[0]);
  if (!(trunk instanceof Mesh)) throw new Error('The body is missing');
  let inside = 0;
  let furthest = 0;
  for (let distance = 0; distance < 3; distance += STEP) {
    dino.walk(distance);
    dino.model.updateMatrixWorld(true);
    for (const leg of legs) {
      // Down the edges of its outer side and its inner side. Every box is 1 wide before scaling.
      for (const x of [-0.5, 0.5]) {
        for (const z of [-0.5, 0.5]) {
          for (let y = -0.5; y <= 0.5; y += 0.1) {
            const point = leg?.localToWorld(new Vector3(x, y, z));
            if (!point) throw new Error('A leg is missing');
            trunk.worldToLocal(point);
            if (Math.abs(point.x) > 0.5 || Math.abs(point.y) > 0.5) continue;
            inside++;
            furthest = Math.max(furthest, Math.abs(point.z));
          }
        }
      }
    }
  }
  expect(inside).toBeGreaterThan(1000);
  expect(furthest).toBeLessThan(0.49);
});
