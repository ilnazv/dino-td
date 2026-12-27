import { Vector3 } from 'three';
import { describe, expect, it } from 'vitest';
import { triceratops } from '../../src/data/enemies';
import { valleyLevel } from '../../src/data/levels';
import { catapult, spearThrower } from '../../src/data/towers';
import { Effects } from '../../src/render/effects';
import { towerLook } from '../../src/render/towers';
import { RELEASE_SECONDS as THROWN } from '../../src/render/towers/catapult';
import { PACE } from '../../src/render/towers/huntingParty';
import { RELEASE_SECONDS } from '../../src/render/towers/spear';
import { Turntable } from '../../src/render/turntable';
import { formsOf } from '../../src/sim/forms';
import type { TowerDef } from '../../src/sim/types';
import { applyCommand, createWorld, stepWorld, type World } from '../../src/sim/world';

const SPEARED = RELEASE_SECONDS * PACE;
const [, pair] = spearThrower.upgrades;
const [party] = pair.upgrades;
const [, stoneNet] = catapult.upgrades;
const [rockslide] = stoneNet.upgrades;

/** Slow dinos that no shot defeats, walking behind each other past a tower. */
function fight(def: TowerDef, count: number, gap: number): World {
  const enemy = { ...triceratops, speed: 0.01, health: 100_000, armor: 0 };
  const waves = [[{ enemy, count, start: 0, interval: 1 / 60 }]];
  const level = { ...valleyLevel, approach: 0, waves, towers: [def], startingMoney: 1000 };
  const world = createWorld(level, 1);
  applyCommand(world, { type: 'startWave' });
  while (world.enemies.length < count) stepWorld(world);
  // The first one is furthest along.
  world.enemies.forEach((dino, i) => {
    dino.distance = 2 - i * gap;
  });
  applyCommand(world, { type: 'buildTower', tower: def.id, tile: { x: 1, y: 1 } });
  return world;
}

/** Runs for some seconds, and returns who threw at which dino. */
function shotsOf(world: World, seconds: number): (readonly [thrower: number, target: number])[] {
  const shots: (readonly [number, number])[] = [];
  for (let i = 0; i < seconds * 60; i++) {
    for (const event of stepWorld(world))
      if (event.type === 'shotFired') shots.push([event.shot.thrower, event.shot.targetId]);
  }
  return shots;
}

describe('a tower with several throwers', () => {
  it('lets them throw in turn, each at another dino', () => {
    const shots = shotsOf(fight(party, 5, 0.1), 0.3);
    expect(shots).toEqual([
      [0, 1],
      [1, 2],
      [2, 3],
      [0, 1],
      [1, 2],
      [2, 3],
    ]);
  });

  it('lets them share a dino when there are fewer', () => {
    const shots = shotsOf(fight(party, 2, 0.1), 0.15);
    expect(shots).toEqual([
      [0, 1],
      [1, 2],
      [2, 2],
    ]);
  });

  it('throws as often as that many single ones', () => {
    expect(shotsOf(fight(spearThrower, 1, 0), 10)).toHaveLength(20);
    expect(shotsOf(fight(pair, 1, 0), 10)).toHaveLength(120);
    // Every third step of the game, which is as close to 3 times 6.6 as it gets.
    expect(shotsOf(fight(party, 1, 0), 10)).toHaveLength(200);
    expect(shotsOf(fight(rockslide, 1, 0), 10)).toHaveLength(55);
  });

  it('aims stones at two crowds, or both at the only one', () => {
    // One dino alone in front, then three together, then two.
    const apart = fight(rockslide, 6, 0);
    [4.5, 2, 1.9, 1.8, -0.4, -0.5].forEach((distance, i) => {
      const dino = apart.enemies[i];
      if (dino) dino.distance = distance;
    });
    expect(shotsOf(apart, 0.3)).toEqual([
      [0, 2],
      [1, 5],
    ]);
    expect(shotsOf(fight(rockslide, 3, 0.1), 0.3)).toEqual([
      [0, 1],
      [1, 1],
    ]);
  });
});

describe('stone rain', () => {
  it('aims where the most dinos are, and not at the first one like other catapults', () => {
    const targets = (def: TowerDef) => {
      const world = fight(def, 4, 0);
      [3.5, 1, 0.9, 0.8].forEach((distance, i) => {
        const dino = world.enemies[i];
        if (dino) dino.distance = distance;
      });
      return shotsOf(world, 0.1);
    };
    expect(targets(catapult)).toEqual([[0, 1]]);
    expect(targets(stoneNet)).toEqual([[0, 2]]);
  });

  it('aims at the first of crowds that are equal', () => {
    expect(shotsOf(fight(stoneNet, 3, 0.1), 0.1)).toEqual([[0, 1]]);
  });
});

describe('a catapult', () => {
  it.each(formsOf(catapult))('is drawn loaded again when $name throws next', (def) => {
    if (def.attack.kind !== 'lobbed') return;
    const tower = towerLook(def.id).create(def);
    const size = () => {
      let least = 1;
      tower.model.updateMatrixWorld(true);
      tower.model.traverse((each) => {
        if (each.name === 'stone' || each.name === 'nest') least = Math.min(least, each.scale.x);
      });
      return least;
    };
    tower.update(null, 10);
    const loaded = size();
    for (let i = 0; i < (def.attack.throwers ?? 1); i++) tower.fire(0, i);
    tower.update(null, 0.5 / def.attack.shotsPerSecond);
    expect(size()).toBeLessThan(0.5 * loaded);
    tower.update(null, 0.5 / def.attack.shotsPerSecond);
    expect(size()).toBeCloseTo(loaded, 1);
  });
});

describe('how several throwers are drawn', () => {
  it('turns both catapults as one, and hunters each by themselves', () => {
    /** Where the shots in hand are after throwing in opposite directions, seen from the middle. */
    const angles = (def: TowerDef, part: string) => {
      const tower = towerLook(def.id).create(def);
      tower.fire(0, 0);
      tower.update(null, 0.4);
      tower.fire(Math.PI, 1);
      tower.update(null, 1e-6);
      tower.model.updateMatrixWorld(true);
      const facing: number[] = [];
      tower.model.traverse((each) => {
        if (!(each instanceof Turntable) || !each.getObjectByName(part)) return;
        const { x, z } = each.getWorldDirection(new Vector3());
        facing.push(Math.atan2(z, x));
      });
      return facing.map((angle) => Math.cos(angle - (facing.at(-1) ?? 0)));
    };
    for (const cosine of angles(rockslide, 'stone')) expect(cosine).toBeCloseTo(1);
    expect(angles(pair, 'spear')[0]).toBeCloseTo(-1);
  });

  it.each([
    { def: pair, part: 'spear', release: SPEARED },
    { def: party, part: 'spear', release: SPEARED },
    { def: rockslide, part: 'stone', release: THROWN },
  ])('$def.name throws from the hands of the one whose turn it is', ({ def, part, release }) => {
    const starts = Array.from({ length: def.attack.throwers }, (_, thrower) => {
      const tower = towerLook(def.id).create(def);
      const heading = Math.atan2(1, 2);
      tower.fire(heading, thrower);
      tower.update(null, release - 1e-6);
      tower.model.updateMatrixWorld(true);
      const held: Vector3[] = [];
      tower.model.traverse((each) => {
        if (each.name === part) held.push(each.getWorldPosition(new Vector3()));
      });

      const effects = new Effects();
      const shot = {
        from: { x: 0, y: 0 },
        to: { x: 2, y: 1 },
        duration: 10,
        splashRadius: 1,
        lineLength: 0,
      };
      towerLook(def.id).launch(effects, { ...shot, thrower, follow: () => null });
      const start = effects.model.children[0]?.position ?? new Vector3();
      expect(held[thrower]?.distanceTo(start)).toBeLessThan(0.02);
      return start;
    });
    // Each from another place.
    const [first, ...others] = starts;
    for (const other of others) expect(first?.distanceTo(other)).toBeGreaterThan(0.2);
  });
});
