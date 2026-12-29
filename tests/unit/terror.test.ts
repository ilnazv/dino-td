import { describe, expect, it } from 'vitest';
import { tyrantKing } from '../../src/data/enemies';
import { levels } from '../../src/data/levels';
import { riverLevels } from '../../src/data/river';
import { towers as basics, catapult, spearThrower, tarSprayer } from '../../src/data/towers';
import { formsOf } from '../../src/sim/forms';
import { loadWorld, saveWorld } from '../../src/sim/save';
import { toSteps } from '../../src/sim/time';
import type { TowerDef, Vec2 } from '../../src/sim/types';
import { stepWorld, type World } from '../../src/sim/world';
import { fight } from './helpers/fight';

const { standsSeconds, warnsSeconds, everySeconds, radius, stopsSeconds } = tyrantKing.terrifies;
const lands = toSteps(warnsSeconds);

const allTowers = basics.flatMap(formsOf);
function towerCalled(id: string): TowerDef {
  const def = allTowers.find((each) => each.id === id);
  if (!def) throw new Error(`No tower ${id}`);
  return def;
}

/** Of a kind that cannot harm him, so that only what he does matters. */
const harmless = (def: TowerDef): TowerDef =>
  def.attack.kind === 'slow' ? def : { ...def, attack: { ...def.attack, damage: 0 } };

/** The Tyrant King at the middle of the first road, which runs along y = 0, about to roar, and towers. */
function start(built: readonly (readonly [TowerDef, Vec2])[]) {
  const world = fight(harmless(spearThrower), { x: 3, y: 1 }, [3], tyrantKing);
  const [tower] = world.towers;
  const [enemy] = world.enemies;
  if (!tower || !enemy) throw new Error('Something is missing');
  world.towers = built.map(([def, tile], id) => ({ ...tower, id, def: harmless(def), tile }));
  enemy.roarIn = 1;
  return { world, enemy };
}

const step = (world: World, steps = 1) =>
  Array.from({ length: steps }, () => stepWorld(world)).flat();
const roars = (world: World, steps: number) =>
  step(world, steps).filter(({ type }) => type === 'terrorRoared').length;
const stopped = ({ towers }: World) => towers.map((tower) => tower.stopped?.by ?? null);

describe('the roar of the Tyrant King', () => {
  it('goes to the side with more people, and stops only the towers there', () => {
    const { world, enemy } = start([
      [spearThrower, { x: 3, y: -1 }],
      [spearThrower, { x: 3, y: 1 }],
      [spearThrower, { x: 4, y: 2 }],
    ]);
    step(world, lands);
    expect(enemy.roarsTo).toBeCloseTo(Math.PI / 2);
    expect(stopped(world)).toEqual([null, null, null]);
    expect(roars(world, 1)).toBe(1);
    expect(stopped(world)).toEqual([null, 'fright', 'fright']);
    step(world, toSteps(stopsSeconds));
    expect(stopped(world)).toEqual([null, null, null]);
  });

  it('counts people and not towers', () => {
    const { world, enemy } = start([
      [spearThrower, { x: 3, y: 1 }],
      [spearThrower, { x: 4, y: 1 }],
      [towerCalled('huntingParty'), { x: 3, y: -1 }],
    ]);
    step(world);
    expect(enemy.roarsTo).toBeCloseTo(-Math.PI / 2);
  });

  it('leaves catapults, pots and ballistas alone, and also what is out of reach', () => {
    const { world } = start([
      [towerCalled('harpooner'), { x: 3, y: 1 }],
      [towerCalled('frogRider'), { x: 4, y: 1 }],
      [catapult, { x: 2, y: 1 }],
      [tarSprayer, { x: 2, y: 2 }],
      [towerCalled('witchDoctor'), { x: 3, y: 2 }],
      [towerCalled('boneBallista'), { x: 4, y: 2 }],
      [spearThrower, { x: 3, y: Math.floor(radius) + 1 }],
    ]);
    step(world, lands + 1);
    expect(stopped(world)).toEqual(['fright', 'fright', null, null, null, null, null]);
  });

  it('waits as long as nobody who throws is in reach', () => {
    const { world, enemy } = start([[catapult, { x: 3, y: 1 }]]);
    const { distance } = enemy;
    expect(roars(world, 2 * toSteps(everySeconds))).toBe(0);
    expect(enemy.distance).toBeGreaterThan(distance);
  });

  it('comes again and again, and he stands still for it', () => {
    const { world, enemy } = start([[spearThrower, { x: 3, y: 1 }]]);
    const { distance } = enemy;
    step(world, toSteps(standsSeconds) - 1);
    expect(enemy.distance).toBe(distance);
    step(world, 2);
    expect(enemy.distance).toBeGreaterThan(distance);
    expect(roars(world, 2 * toSteps(everySeconds))).toBe(2);
  });

  it('does not come if he is defeated before', () => {
    const { world } = start([[spearThrower, { x: 3, y: 1 }]]);
    step(world, lands - 1);
    world.enemies = [];
    expect(roars(world, 5)).toBe(0);
  });

  it('goes on in a saved game', () => {
    const { world, enemy } = start([[spearThrower, { x: 3, y: 1 }]]);
    step(world, 5);
    const loaded = loadWorld(world.level, JSON.parse(JSON.stringify(saveWorld(world))));
    const { roaring, roarsTo, roarIn } = enemy;
    expect(roaring).toBeGreaterThan(0);
    expect(loaded.enemies[0]).toMatchObject({ roaring, roarsTo, roarIn });
  });

  it('comes in no level yet', () => {
    const dinos = [...levels, ...riverLevels].flatMap(({ waves }) => waves.flat());
    expect(dinos.map(({ enemy }) => enemy.id)).not.toContain(tyrantKing.id);
  });
});

it('frightens the people of exactly those towers that throw by hand', () => {
  const byHand = allTowers.filter((def) => def.byHand);
  expect(byHand.map(({ id }) => id).sort()).toEqual(
    ['spear', 'harpooner', 'huntingPair', 'huntingParty', 'poisonSpears', 'frogRider'].sort(),
  );
});
