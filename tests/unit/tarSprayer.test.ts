import { Group, InstancedMesh, Matrix4, Vector3 } from 'three';
import { describe, expect, it } from 'vitest';
import { tarSprayer } from '../../src/data/towers';
import { DinoModel } from '../../src/render/dino';
import { Dripper } from '../../src/render/drip';
import { Effects } from '../../src/render/effects';
import { createTower, type TowerModel } from '../../src/render/tower';

const FRAME = 1 / 60;

/** Where the drops are that can be seen. */
function sprayed(tower: TowerModel): Vector3[] {
  const swarm = tower.model.children.at(-1);
  if (!(swarm instanceof InstancedMesh)) throw new Error('The sprayer has no drops');
  return Array.from({ length: swarm.count }, (_, i) => {
    const matrix = new Matrix4();
    swarm.getMatrixAt(i, matrix);
    return matrix;
  })
    .filter((matrix) => matrix.getMaxScaleOnAxis() > 0)
    .map((matrix) => new Vector3().setFromMatrixPosition(matrix).multiply(tower.model.scale));
}

function run(tower: TowerModel, seconds: number, inRange: boolean): void {
  for (let i = 0; i < Math.round(seconds / FRAME); i++) tower.update(null, FRAME, inRange);
}

describe('a tar sprayer', () => {
  it('sprays only while a dino is in range, and lets drops in the air land', () => {
    const tower = createTower(tarSprayer.id, tarSprayer);
    run(tower, 1, false);
    expect(sprayed(tower)).toHaveLength(0);

    run(tower, 0.2, true);
    const few = sprayed(tower).length;
    expect(few).toBeGreaterThan(0);
    run(tower, 2, true);
    expect(sprayed(tower).length).toBeGreaterThan(few);

    run(tower, 0.1, false);
    expect(sprayed(tower).length).toBeGreaterThan(0);
    run(tower, 1.2, false);
    expect(sprayed(tower)).toHaveLength(0);
  });

  it('keeps its drops within its range, all the way around and in a steady stream', () => {
    const tower = createTower(tarSprayer.id, tarSprayer);
    run(tower, 1, true);
    const sides = new Set<number>();
    for (let i = 0; i < 300; i++) {
      tower.update(null, FRAME, true);
      const drops = sprayed(tower);
      expect(drops.length).toBeGreaterThan(20);
      for (const { x, y, z } of drops) {
        expect(Math.hypot(x, z)).toBeLessThanOrEqual(tarSprayer.range + 1e-6);
        expect(y).toBeGreaterThan(-1e-6);
        sides.add(Math.floor(((Math.atan2(z, x) + Math.PI) / Math.PI) * 3.999));
      }
    }
    expect(sides.size).toBe(8);
  });

  it('does not send out a clump of drops when the next dino comes soon', () => {
    const tower = createTower(tarSprayer.id, tarSprayer);
    run(tower, 2, true);
    run(tower, 0.6, false);
    const before = sprayed(tower).length;
    run(tower, 0.05, true);
    expect(sprayed(tower).length).toBeLessThan(before + 6);
  });

  it('rattles only while it boils over', () => {
    const tower = createTower(tarSprayer.id, tarSprayer);
    const tilt = (inRange: boolean) => {
      let most = 0;
      for (let i = 0; i < 60; i++) {
        tower.update(null, FRAME, inRange);
        // The pot is the only group that tilts. Single meshes, such as logs, may lean by themselves.
        tower.model.traverse((part) => {
          if (part instanceof Group)
            most = Math.max(most, Math.abs(part.rotation.x), Math.abs(part.rotation.z));
        });
      }
      return most;
    };
    expect(tilt(false)).toBe(0);
    expect(tilt(true)).toBeGreaterThan(0.02);
    run(tower, 2, false);
    expect(tilt(false)).toBeLessThan(0.001);
  });

  it('stands still while time does', () => {
    const tower = createTower(tarSprayer.id, tarSprayer);
    run(tower, 1, true);
    const before = sprayed(tower);
    tower.update(null, 0, true);
    expect(sprayed(tower)).toEqual(before);
  });
});

describe('a slowed dino', () => {
  it('drips as it walks, and stops when it leaves the tar or stands still', () => {
    const { model } = new DinoModel('raptor');
    const effects = new Effects();
    const dripper = new Dripper();
    const walk = (from: number, to: number, slowed: boolean) => {
      for (let distance = from; distance <= to; distance += 0.05) {
        model.position.x = distance;
        dripper.update(model, distance, slowed, effects);
      }
      return effects.model.children.length;
    };
    expect(walk(0, 1, false)).toBe(0);
    const drips = walk(1, 2, true);
    expect(drips).toBeGreaterThanOrEqual(4);
    expect(walk(2, 2, true)).toBe(drips);
    expect(walk(2, 3, false)).toBe(drips);
    effects.update(0.4);
    expect(effects.model.children[0]?.position.y).toBe(0);
    effects.update(1);
    expect(effects.model.children).toHaveLength(0);
  });
});
