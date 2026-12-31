import { Quaternion } from 'three';
import { describe, expect, it } from 'vitest';
import { forecast } from '../../scripts/balance/forecast';
import { rankTiles } from '../../scripts/balance/tiles';
import { compy, nightwing, oryctodromeus, pteranodon } from '../../src/data/enemies';
import { valleyLevel } from '../../src/data/levels';
import { catapult, spearThrower, tarSprayer } from '../../src/data/towers';
import { nightwingTrial, trialLevels } from '../../src/data/trials';
import { Effects } from '../../src/render/effects';
import { Herd } from '../../src/render/herd';
import { Village } from '../../src/render/themes/jungle/village';
import { isInAir } from '../../src/sim/air';
import { findTarget, isInReach } from '../../src/sim/combat';
import type { GameEvent } from '../../src/sim/events';
import { formsOf } from '../../src/sim/forms';
import { loadWorld, saveWorld } from '../../src/sim/save';
import { placeOf, shortcutOf } from '../../src/sim/shortcut';
import { isSeen } from '../../src/sim/sight';
import { toSteps } from '../../src/sim/time';
import type { EnemyDef, LevelDef, MapDef, TowerDef } from '../../src/sim/types';
import { applyCommand, createWorld, type Enemy, stepWorld, type World } from '../../src/sim/world';
import { Footsteps } from '../../src/sound/footsteps';

/** The road goes 10 tiles right, 6 down and 10 back. The line leaves out all of that but the ends. */
const map: MapDef = {
  id: 'bend',
  width: 13,
  height: 9,
  path: [
    { x: 0, y: 1 },
    { x: 10, y: 1 },
    { x: 10, y: 7 },
    { x: 0, y: 7 },
  ],
  flight: [
    { x: 4, y: 1 },
    { x: 4, y: 7 },
  ],
};
const [LEAVES, RETURNS] = [4, 22];
/** So tough that nothing defeats it, and it does not pay. */
const flyer = { ...pteranodon, health: 1e6 };
const forms = [spearThrower, catapult, tarSprayer].flatMap(formsOf);
const straight = forms.filter(({ attack }) => attack.kind === 'direct');
const others = forms.filter(({ attack }) => attack.kind !== 'direct');

function start(enemy: EnemyDef = flyer, tower?: TowerDef, on: Partial<LevelDef> = {}): World {
  const level: LevelDef = {
    ...valleyLevel,
    map,
    approach: 0,
    startingMoney: 1e5,
    towers: [tower ?? spearThrower],
    waves: [[{ enemy, count: 1, start: 0, interval: 1 }]],
    ...on,
  };
  const world = createWorld(level, 1);
  if (tower) applyCommand(world, { type: 'buildTower', tower: tower.id, tile: { x: 5, y: 4 } });
  applyCommand(world, { type: 'startWave' });
  stepWorld(world);
  return world;
}

function first(world: World): Enemy {
  const [enemy] = world.enemies;
  if (!enemy) throw new Error('No dino is there');
  return enemy;
}

/** Steps until the first dino is this far, and returns what happened. */
function flyTo(world: World, distance: number): GameEvent[] {
  const events: GameEvent[] = [];
  while (first(world).distance < distance) events.push(...stepWorld(world));
  return events;
}

const digger = (world: World) => world.enemies.find(({ def }) => def === oryctodromeus);

describe('a dino that flies', () => {
  it('follows the road, crosses the bend on the line, and follows the road again', () => {
    const world = start();
    flyTo(world, 2);
    expect(placeOf(world, first(world)).y).toBe(1);
    flyTo(world, (LEAVES + RETURNS) / 2);
    const { x, y } = placeOf(world, first(world));
    expect(x).toBeCloseTo(4);
    expect(y).toBeCloseTo(4, 0);
    flyTo(world, RETURNS + 1);
    expect(placeOf(world, first(world)).y).toBe(7);
  });

  it('needs only the time for the shorter way', () => {
    const steps = (world: World) => {
      const from = world.waveStep;
      flyTo(world, RETURNS);
      return world.waveStep - from;
    };
    const { flight: _, ...round } = map;
    const [short, long] = [steps(start()), steps(start(flyer, undefined, { map: round }))];
    // 4 tiles and 6 across, instead of 22.
    expect(short / long).toBeCloseTo(10 / 22, 1);
  });

  it.each(straight)('is hit by what is thrown straight: $name', (tower) => {
    const world = start(flyer, tower);
    flyTo(world, RETURNS);
    expect(first(world).health).toBeLessThan(flyer.health);
  });

  it.each(others)('is out of reach of all else: $name', (tower) => {
    const world = start(flyer, tower);
    const [built] = world.towers;
    while (first(world).distance < RETURNS) {
      stepWorld(world);
      expect(built && findTarget(world, built)).toBeNull();
      expect(first(world)).toMatchObject({
        health: flyer.health,
        slowPercent: 0,
        tar: null,
        brew: null,
        held: 0,
        thrownBack: 0,
      });
    }
  });

  it('is not hit by a stone that was meant for a dino below it', () => {
    const both = [flyer, { ...compy, health: 1e6, speed: flyer.speed }];
    const waves = [both.map((enemy) => ({ enemy, count: 1, start: 0, interval: 1 }))];
    const { flight: _, ...round } = map;
    const world = start(flyer, catapult, { waves, map: { ...round, path: map.flight ?? [] } });
    const [above, below] = world.enemies;
    while (world.enemies.length === 2) stepWorld(world);
    expect(above?.health).toBe(flyer.health);
    expect(below?.health).toBeLessThan(1e6);
  });
});

describe('Nightwing', () => {
  it('walks on either side of the loop, and flies straight across it even in the dark', () => {
    const world = start(nightwing, undefined, { ...nightwingTrial, approach: 0 });
    const dino = first(world);
    const feet = new Footsteps();
    const line = shortcutOf(world.level.map, nightwing);
    if (!line) throw new Error('No flight');
    let airborne = 0;
    let steps = 0;
    while (dino.distance < line.returns + 2) {
      expect(placeOf(world, dino).y).toBeCloseTo(5);
      expect(isSeen(world, dino)).toBe(true);
      if (dino.distance > line.leaves && dino.distance < line.returns) {
        expect(isInAir(world, dino)).toBe(true);
        expect(isInReach(world, dino)).toBe(false);
        expect(feet.heard(world)).toBe(false);
        airborne++;
      } else {
        expect(isInAir(world, dino)).toBe(false);
        expect(isInReach(world, dino)).toBe(true);
        if (feet.heard(world)) steps++;
      }
      stepWorld(world);
    }
    expect(steps).toBeGreaterThan(0);
    expect(Math.abs(airborne - toSteps(line.length / nightwing.takesWing))).toBeLessThanOrEqual(1);
  });

  it.each(forms)('only takes hits in flight from straight shots, testing $name', (tower) => {
    const world = start(nightwing, tower);
    const dino = first(world);
    dino.distance = LEAVES + 0.1;
    flyTo(world, RETURNS - 0.1);
    expect(dino.health < nightwing.health).toBe(tower.attack.kind === 'direct');
    expect(dino.slowPercent).toBe(0);
    expect(dino.brew).toBeNull();
  });

  it('walks the whole way if the map has no flight line', () => {
    const world = start(nightwing, undefined, { map: { ...map, flight: undefined } });
    flyTo(world, 9);
    expect(isInAir(world, first(world))).toBe(false);
    expect(placeOf(world, first(world)).y).toBe(1);
  });

  it('lets sticky tar wear off while flying and walks at full speed on landing', () => {
    const world = start(nightwing);
    const dino = first(world);
    dino.distance = LEAVES + 0.1;
    dino.tar = { slowPercent: 40, stepsLeft: toSteps(1) };
    flyTo(world, RETURNS + 0.1);
    expect(dino.tar).toBeNull();
    expect(dino.slowPercent).toBe(0);
  });

  it('can be targeted in the dark beyond the lamp, without lighting up a neighbour', () => {
    const waves = [
      [nightwing, pteranodon].map((enemy) => ({ enemy, count: 1, start: 0, interval: 1 })),
    ];
    const world = start(nightwing, spearThrower, {
      waves,
      map: { ...map, dark: { lamp: 1, lights: [] } },
    });
    const [boss, other] = world.enemies;
    const [tower] = world.towers;
    if (!boss || !other || !tower) throw new Error('Missing dino or tower');
    boss.distance = LEAVES + (RETURNS - LEAVES) / 4;
    other.distance = boss.distance;
    expect(isSeen(world, other)).toBe(false);
    expect(findTarget(world, tower)).toBe(boss);
  });

  it('marks the landing spot during flight and removes it if defeated in the air', () => {
    const world = start(nightwing);
    const dino = first(world);
    const effects = new Effects();
    const herd = new Herd(map.path, effects, new Quaternion(), new Village(map, effects), {}, map);
    herd.update(world, 1, 0);
    const rings = herd.model.children.find(({ position }) => position.x === 4 && position.z === 7);
    expect(rings?.visible).toBe(false);
    flyTo(world, (LEAVES + RETURNS) / 2);
    herd.update(world, 1, 0);
    expect(herd.positionOf(dino.id)?.height).toBeGreaterThan(2);
    expect(rings?.visible).toBe(true);
    dino.health = 0;
    stepWorld(world);
    herd.update(world, 1, 0);
    expect(herd.model.children).not.toContain(rings);
  });
});

describe('what a dino carries', () => {
  const falls = toSteps(pteranodon.carries.fallSeconds);

  it('is dropped where the line ends, belongs to its wave, and walks once it has landed', () => {
    const world = start();
    expect(flyTo(world, RETURNS - 0.1).some(({ type }) => type === 'loadDropped')).toBe(false);
    expect(first(world).loaded).toBe(true);
    const events = flyTo(world, RETURNS + 0.05);
    expect(events.filter(({ type }) => type === 'loadDropped')).toHaveLength(1);
    expect(first(world).loaded).toBe(false);
    while (!digger(world)) stepWorld(world);
    const dropped = digger(world);
    expect(dropped).toMatchObject({ distance: RETURNS, wave: 1 });
    while (dropped && isInAir(world, dropped)) {
      expect(dropped.distance).toBe(RETURNS);
      stepWorld(world);
    }
    stepWorld(world);
    expect(dropped?.distance).toBeGreaterThan(RETURNS);
    expect(falls).toBeGreaterThan(0);
  });

  it('counts as one dino more that can get through', () => {
    const world = start(flyer, undefined, { startingLives: 10 });
    while (world.status === 'wave') stepWorld(world);
    expect(world.lives).toBe(10 - pteranodon.livesLost - oryctodromeus.livesLost);
  });

  it('is not dropped by one that is defeated over the line', () => {
    const world = start(flyer, spearThrower);
    flyTo(world, (LEAVES + RETURNS) / 2 - 1);
    first(world).health = 1;
    const events: GameEvent[] = [];
    while (world.status === 'wave') {
      if (world.enemies[0]) expect(first(world).distance).toBeLessThan(RETURNS);
      events.push(...stepWorld(world));
      expect(digger(world)).toBeUndefined();
    }
    expect(events.some(({ type }) => type === 'loadDropped')).toBe(false);
    expect(world.lives).toBe(valleyLevel.startingLives);
  });

  it('is dropped only once, also by one that is thrown back over the line', () => {
    const world = start();
    const events = flyTo(world, RETURNS + 0.1);
    first(world).thrownBack = 2;
    for (let i = 0; first(world).thrownBack > 0 && i < 1000; i++) events.push(...stepWorld(world));
    expect(first(world).distance).toBeLessThan(RETURNS);
    events.push(...flyTo(world, RETURNS + 1));
    expect(events.filter(({ type }) => type === 'loadDropped')).toHaveLength(1);
    expect(world.enemies.filter(({ def }) => def === oryctodromeus)).toHaveLength(1);
  });

  it('stays with it on a map without a line', () => {
    const { flight: _, ...round } = map;
    const world = start(flyer, undefined, { map: round });
    while (world.status === 'wave') {
      stepWorld(world);
      expect(digger(world)).toBeUndefined();
    }
  });

  it('is only reached by what is thrown straight while it falls', () => {
    for (const [tower, isSeen] of [
      [spearThrower, true],
      [catapult, false],
    ] as const) {
      const world = start(flyer, tower);
      flyTo(world, RETURNS + 0.05);
      while (!digger(world)) stepWorld(world);
      world.enemies = world.enemies.filter(({ def }) => def === oryctodromeus);
      const [built] = world.towers;
      expect(built && findTarget(world, built, 9) !== null).toBe(isSeen);
    }
  });

  it('is kept in a saved game, also as it falls', () => {
    const world = start();
    for (const distance of [LEAVES + 1, RETURNS + 0.05]) {
      flyTo(world, distance);
      const loaded = loadWorld(world.level, JSON.parse(JSON.stringify(saveWorld(world))));
      for (let i = 0; i < 2 * falls; i++) {
        stepWorld(loaded);
        stepWorld(world);
      }
      expect(loaded.enemies).toEqual(world.enemies);
      expect(loaded.enemies).toHaveLength(distance > RETURNS ? 2 : 1);
    }
  });
});

describe('a line for dinos that fly', () => {
  it('starts and ends on the road of each map that has one', () => {
    const maps = trialLevels.map(({ map }) => map).filter(({ flight }) => flight);
    expect(maps.length).toBeGreaterThan(0);
    for (const each of maps) {
      const { leaves = 0, returns = 0 } = shortcutOf(each, { flies: true }) ?? {};
      expect(returns).toBeGreaterThan(leaves);
    }
  });

  it('is worth something only to towers that throw straight, for simulated players', () => {
    const scoreAt = (tower: TowerDef, x: number, y: number) => {
      const world = start(flyer, undefined, { towers: [tower] });
      return rankTiles(world, tower).find(({ tile }) => tile.x === x && tile.y === y)?.score ?? 0;
    };
    // In the middle of the bend, where the road is out of reach.
    const { range } = spearThrower;
    expect(range).toBeLessThan(3);
    expect(scoreAt(spearThrower, 4, 4)).toBeGreaterThan(0);
    expect(scoreAt({ ...catapult, range }, 4, 4)).toBe(0);
  });

  it('counts in their forecasts, where only those towers do harm', () => {
    const guess = (def: TowerDef) => {
      const world = start(flyer, undefined, { towers: [def] });
      const wave = [{ enemy: pteranodon, count: 5, start: 0, interval: 1 }];
      return forecast(world, [{ def, tile: { x: 5, y: 4 } }], wave);
    };
    expect(guess(spearThrower)).toBeGreaterThan(0);
    expect(guess(catapult)).toBe(0);
    expect(guess(tarSprayer)).toBe(0);
  });
});

describe('a drawn dino that flies', () => {
  it('is hit high above the ground, unlike the one that it has dropped', () => {
    const world = start();
    const effects = new Effects();
    const herd = new Herd(map.path, effects, new Quaternion(), new Village(map, effects), {}, map);
    herd.update(world, 1, 0);
    const { id } = first(world);
    expect(herd.positionOf(id)?.height).toBeGreaterThan(1.2);
    flyTo(world, RETURNS + 2);
    herd.update(world, 1, 0);
    const dropped = digger(world);
    expect(dropped && herd.positionOf(dropped.id)).toBeTruthy();
    expect(dropped && herd.positionOf(dropped.id)?.height).toBeUndefined();
  });
});
