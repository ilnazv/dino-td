import { Box3 } from 'three';
import { describe, expect, it } from 'vitest';
import { DinoModel } from '../../src/render/dino';

const dino = new DinoModel('nightwing');

/** How far it reaches in each direction, in tiles. */
function reach(distance: number, beats: number, air: number): Box3 {
  dino.foldingWings?.fly(dino.model, beats, air);
  dino.walk(distance);
  dino.model.updateMatrixWorld(true);
  // The skin of its wings moves without a new shape, so its old bounds do not count.
  dino.model.traverse((part) => {
    if ('geometry' in part) (part.geometry as { boundingBox: unknown }).boundingBox = null;
  });
  return new Box3().setFromObject(dino.model, true);
}

const shares = Array.from({ length: 24 }, (_, i) => i / 24);

describe('Nightwing', () => {
  it('stands on the ground on foot, with its wings close to its body', () => {
    for (const share of shares) {
      const { min, max } = reach(share * 2, 0, 0);
      expect(min.y).toBeGreaterThan(-0.1);
      expect(min.y).toBeLessThan(0.05);
      expect(max.z - min.z).toBeLessThan(1.7);
    }
  });

  it('is clear of the ground in flight, however far down its wings are', () => {
    for (const share of shares) expect(reach(0, share, 1).min.y).toBeGreaterThan(0.2);
  });

  it('spreads its wings wide in flight', () => {
    const { min, max } = reach(0, 0.25, 1);
    expect(max.z - min.z).toBeGreaterThan(5);
    expect(max.z + min.z).toBeCloseTo(0, 1);
  });

  it('takes off without a jump', () => {
    let last = reach(0, 0, 0).max.y;
    for (let air = 0.02; air <= 1; air += 0.02) {
      const { y } = reach(0, 0, air).max;
      expect(Math.abs(y - last)).toBeLessThan(0.15);
      last = y;
    }
  });
});
