import { Vector3 } from 'three';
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
