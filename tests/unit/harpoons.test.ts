import { Vector3 } from 'three';
import { describe, expect, it } from 'vitest';
import { triceratops } from '../../src/data/enemies';
import { spearThrower } from '../../src/data/towers';
import { Effects } from '../../src/render/effects';
import { towerLook } from '../../src/render/towers';
import { BoneBallista } from '../../src/render/towers/boneBallista';
import { END_HEIGHT } from '../../src/render/towers/spear';
import { applyCommand, stepWorld, type World } from '../../src/sim/world';
import { fight } from './helpers/fight';

const [harpooner] = spearThrower.upgrades;
const [boneBallista] = harpooner.upgrades;
const HARPOON = harpooner.attack.damage;
const BONE = boneBallista.attack.damage;
const { health, armor } = triceratops;

/** The health that each dino loses to the first shot. */
function firstShot(world: World): readonly number[] {
  const all = [...world.enemies];
  for (let i = 0; i < 14; i++) stepWorld(world);
  return all.map((dino) => health - dino.health);
}

describe('harpoons', () => {
  it('ignore armor', () => {
    const at = { x: 7, y: 0 };
    expect(armor).toBeGreaterThan(0);
    expect(firstShot(fight(spearThrower, at, [5]))).toEqual([spearThrower.attack.damage - armor]);
    expect(firstShot(fight(harpooner, at, [5]))).toEqual([HARPOON]);
  });

  it('are not thrown at a dino that those in the air defeat', () => {
    const world = fight(harpooner, { x: 7, y: 0 }, [5], { ...triceratops, health: 30, armor: 25 });
    applyCommand(world, { type: 'buildTower', tower: harpooner.id, tile: { x: 7, y: 1 } });
    stepWorld(world);
    expect(world.shots).toHaveLength(1);
  });

  it('of a ballista go through up to five dinos in a line', () => {
    const at = { x: 7, y: 0 };
    const line = [5.8, 5.2, 4.6, 4, 3.4, 2.8];
    const hits = [BONE, BONE, BONE, BONE, BONE, 0];
    expect(firstShot(fight(boneBallista, at, line))).toEqual(hits);
    // The harpooner's stop at the first.
    expect(firstShot(fight(harpooner, at, [5.8, 5]))).toEqual([HARPOON, 0]);
  });

  it('reach others behind the range, but not past the end of the line', () => {
    const { range, attack } = boneBallista;
    const { length } = attack.line;
    expect(length).toBeGreaterThan(range);
    const beyond = [4, 7 - length + 0.1, 7 - length - 0.1];
    expect(firstShot(fight(boneBallista, { x: 7, y: 0 }, beyond))).toEqual([BONE, BONE, 0]);
  });

  it('miss dinos beside the line and behind the tower', () => {
    // The path goes down on x = 6. The target is on (6, 5), the others on (6, 4), (6, 3) and (6, 2).
    const world = fight(boneBallista, { x: 7, y: 4 }, [11, 10, 9, 8]);
    expect(firstShot(world)).toEqual([BONE, 0, 0, 0]);
  });

  it('always hit the target, even behind five others', () => {
    // Around the corner from (3, 1), all six are in a line. The first one is the target, and furthest away.
    const world = fight(boneBallista, { x: 3, y: 1 }, [6.3, 5.7, 5.6, 5.5, 5.4, 5.3]);
    expect(firstShot(world)).toEqual([BONE, 0, BONE, BONE, BONE, BONE]);
  });
});

describe('a flying harpoon', () => {
  it('leaves the ballista where it lay, hits in time, and flies on to the end of its line', () => {
    const ballista = new BoneBallista();
    ballista.fire(0.5);
    ballista.update(null, 0.0849);
    const lay = ballista.muzzle();

    const effects = new Effects();
    const to = { x: 2 * Math.cos(0.5), y: 2 * Math.sin(0.5) };
    const shot = { thrower: 0, from: { x: 0, y: 0 }, to, duration: 0.2, splashRadius: 0 };
    towerLook('boneBallista').launch(effects, { ...shot, lineLength: 4.5, follow: () => null });
    const [harpoon] = effects.model.children;
    expect(harpoon?.position.distanceTo(lay)).toBeLessThan(0.02);
    const count = () => effects.model.children.length;
    effects.update(0.199);
    expect(count()).toBe(2);
    effects.update(0.002);
    expect(harpoon?.position.distanceTo(new Vector3(to.x, END_HEIGHT, to.y))).toBeLessThan(0.05);
    // A flash, a ring and splinters.
    expect(count()).toBe(5);

    let furthest = 0;
    for (let i = 0; i < 120; i++) {
      effects.update(1 / 60);
      if (harpoon?.parent) furthest = Math.hypot(harpoon.position.x, harpoon.position.z);
    }
    expect(furthest).toBeGreaterThan(4);
    expect(count()).toBe(0);
  });
});
