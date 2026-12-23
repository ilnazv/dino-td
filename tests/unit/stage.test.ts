import { Vector3 } from 'three';
import { describe, expect, it } from 'vitest';
import { levels } from '../../src/data/levels';
import { createSun, middleOf } from '../../src/render/stage';
import { playableArea } from '../../src/render/themes/jungle/jungleLayout';

describe.each(levels)('the light on $name', ({ map }) => {
  it('casts shadows on every tile, also of tall things', () => {
    const sun = createSun(middleOf(map), map);
    sun.updateMatrixWorld();
    sun.shadow.camera.updateProjectionMatrix();
    sun.shadow.updateMatrices(sun);
    const { left, right, top, bottom } = playableArea(map);
    for (const x of [left, right]) {
      for (const z of [top, bottom]) {
        for (const y of [0, 2]) {
          const seen = new Vector3(x, y, z).project(sun.shadow.camera);
          expect(Math.max(Math.abs(seen.x), Math.abs(seen.y), Math.abs(seen.z))).toBeLessThan(1);
        }
      }
    }
  });
});
