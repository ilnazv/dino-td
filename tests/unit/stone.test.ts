import { Vector3 } from 'three';
import { describe, expect, it, vi } from 'vitest';
import { catapult } from '../../src/data/towers';
import { DustCloud, Effects } from '../../src/render/effects';
import { PEOPLE_SIZE } from '../../src/render/sizes';
import { createTower, type TowerModel } from '../../src/render/tower';
import {
  catapultLook,
  RELEASE_SECONDS,
  releasePoint,
  StoneFlight,
} from '../../src/render/towers/catapult';

const FRAME = 1 / 60;

/** The boulder in the basket. */
function heldStone(tower: TowerModel): { at: Vector3; ready: boolean } {
  tower.model.updateMatrixWorld(true);
  const stone = tower.model.getObjectByName('stone');
  if (!stone) throw new Error('The catapult has no stone');
  return {
    at: stone.getWorldPosition(new Vector3()),
    ready: stone.visible && stone.scale.x > 0.99,
  };
}

describe('a catapult', () => {
  it('lets go of its stone where the flying one starts', () => {
    const tower = createTower(catapult.id, catapult);
    const heading = 2;
    tower.fire(heading);
    const low = heldStone(tower).at.y;
    tower.update(heading, RELEASE_SECONDS - 1e-6);
    const { at, ready } = heldStone(tower);
    expect(ready).toBe(true);
    expect(at.y).toBeGreaterThan(low + 0.2);
    const start = releasePoint({ x: 0, y: 0 }, heading).multiplyScalar(PEOPLE_SIZE);
    expect(at.distanceTo(start)).toBeLessThan(0.01);
    tower.update(heading, FRAME);
    expect(heldStone(tower).ready).toBe(false);
  });

  it('has a new stone in the lowered cup before the next shot', () => {
    const tower = createTower(catapult.id, catapult);
    const { at } = heldStone(tower);
    tower.fire(0);
    tower.update(0, 1);
    expect(heldStone(tower).ready).toBe(false);
    tower.update(0, 1 / catapult.attack.shotsPerSecond - 1 - FRAME);
    expect(heldStone(tower).ready).toBe(true);
    expect(heldStone(tower).at.distanceTo(at)).toBeLessThan(0.01);
  });
});

describe('a flying stone', () => {
  it('waits for the arm, tumbles, and lands on the ground where it was aimed', () => {
    const onHit = vi.fn();
    const start = new Vector3(0, 1.3, 0);
    const flight = new StoneFlight({ start, to: { x: 2, y: 1 }, delay: 0.1, duration: 0.4, onHit });
    expect(flight.model.visible).toBe(false);
    flight.update(0.2);
    expect(flight.model.visible).toBe(true);
    const turned = flight.model.quaternion.clone();
    flight.update(0.1);
    expect(flight.model.position.y).toBeGreaterThan(1.3);
    expect(flight.model.quaternion.angleTo(turned)).toBeGreaterThan(0.5);
    expect(onHit).not.toHaveBeenCalled();
    expect(flight.update(0.2)).toBe(false);
    expect(onHit).toHaveBeenCalledExactlyOnceWith(new Vector3(2, 0, 1));
  });

  it('lands when the simulation does its damage, in dust that then clears', () => {
    const effects = new Effects();
    const to = { x: 2, y: 0 };
    const { flightTime: duration, splashRadius } = catapult.attack;
    catapultLook.launch(effects, {
      thrower: 0,
      from: { x: 0, y: 0 },
      to,
      duration,
      splashRadius,
      lineLength: 0,
      follow: () => null,
    });
    const hasDust = () => effects.model.children.some((child) => child.children.length > 0);
    effects.update(duration - FRAME);
    expect(hasDust()).toBe(false);
    effects.update(FRAME + 1e-6);
    expect(hasDust()).toBe(true);
    for (let i = 0; i < 90; i++) effects.update(FRAME);
    expect(effects.model.children).toHaveLength(0);
  });

  it('leaves a mark exactly as wide as the area it hit', () => {
    const dust = new DustCloud(new Vector3(), 1.5);
    dust.update(0.2);
    const mark = dust.model.children[0];
    expect(mark?.scale.x).toBeCloseTo(1.5);
  });
});
