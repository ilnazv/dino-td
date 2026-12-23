import { Mesh, Vector3 } from 'three';
import { describe, expect, test } from 'vitest';
import { enemies } from '../../src/data/enemies';
import { DinoModel } from '../../src/render/dino';
import { dinoLook } from '../../src/render/dinos';

const STEP = 0.005;
/** One in the data, or one that has no look of its own. */
const ids = [...enemies.map(({ id }) => id), 'unicorn'];

/** Moves a dino to where it is after walking some distance along +x. */
function walkTo(dino: DinoModel, distance: number): void {
  dino.model.position.x = distance;
  dino.walk(distance);
  dino.model.updateMatrixWorld(true);
}

const legsOf = (id: string) => dinoLook(id).build().legs;
const partsOf = (dino: DinoModel, name: string) => dino.model.getObjectsByProperty('name', name);

/** Where the tips of its toes are in the scene. */
function toesOf(dino: DinoModel, id: string): Vector3[] {
  const legs = legsOf(id);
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

describe.each(ids)('a walking %s', (id) => {
  test('lifts every foot, and never slides one that is on the ground', () => {
    const dino = new DinoModel(id);
    walkTo(dino, 0);
    let before = toesOf(dino, id);
    const lifted = new Set<number>();
    let planted = 0;
    for (let distance = STEP; distance < 3; distance += STEP) {
      walkTo(dino, distance);
      const toes = toesOf(dino, id);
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
    const dino = new DinoModel(id);
    dino.flinch(sinceHit);
    const legs = legsOf(id);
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
    const dino = new DinoModel(id);
    const bends: number[] = [];
    for (let distance = 0; distance < 2; distance += 0.02) {
      dino.walk(distance);
      bends.push(Math.abs(partsOf(dino, 'shin')[0]?.rotation.z ?? 0));
    }
    expect(Math.max(...bends) - Math.min(...bends)).toBeGreaterThan(0.4);
  });
});

test.each([
  ['walks', Number.POSITIVE_INFINITY],
  ['flinches', 0.06],
])('a triceratops keeps its legs from showing through its sides as it %s', (_, sinceHit) => {
  const dino = new DinoModel('triceratops');
  dino.flinch(sinceHit);
  const trunk = meshIn(dino.model.children[0]);
  trunk.geometry.computeBoundingBox();
  const box = trunk.geometry.boundingBox;
  if (!box) throw new Error('The body has no size');
  let inside = 0;
  let furthest = 0;
  for (let distance = 0; distance < 3; distance += STEP) {
    walkTo(dino, distance);
    for (const part of [...partsOf(dino, 'thigh'), ...partsOf(dino, 'shin')]) {
      const corners = cornersOf(meshIn(part)).map((corner) => trunk.worldToLocal(corner));
      // Sides are flat, so they show through where the line between two corners does.
      for (let i = 0; i < corners.length; i += 3) {
        const [a, b] = [corners[i], corners[i + 1]];
        if (!a || !b) continue;
        for (let share = 0; share <= 1; share += 0.25) {
          const point = a.clone().lerp(b, share);
          if (point.x < box.min.x || point.x > box.max.x) continue;
          if (point.y < box.min.y || point.y > box.max.y) continue;
          inside++;
          furthest = Math.max(furthest, Math.abs(point.z));
        }
      }
    }
  }
  expect(inside).toBeGreaterThan(1000);
  expect(furthest).toBeLessThan(box.max.z - 0.005);
});
