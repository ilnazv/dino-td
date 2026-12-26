import { Quaternion } from 'three';
import { describe, expect, it } from 'vitest';
import { broodMother, compy, enemies, raptor, triceratops } from '../../src/data/enemies';
import { levels, valleyLevel } from '../../src/data/levels';
import { dinoLook } from '../../src/render/dinos';
import { Effects } from '../../src/render/effects';
import { Herd } from '../../src/render/herd';
import { laneOf, roadSpot } from '../../src/render/lanes';
import { dirtRoad } from '../../src/render/themes/jungle/dirtRoad';
import { Village } from '../../src/render/themes/jungle/village';
import { pathLength, pointAt } from '../../src/sim/path';
import type { EnemyDef } from '../../src/sim/types';
import { applyCommand, createWorld, stepWorld } from '../../src/sim/world';

const widthOf = ({ id }: EnemyDef) => dinoLook(id).halfWidth * dinoLook(id).scale;
const ids = Array.from({ length: 300 }, (_, i) => i + 1);
const lanes = (def: EnemyDef) => ids.map((id) => laneOf(id, widthOf(def)));

describe('the places of dinos across the road', () => {
  it('are spread evenly over both sides', () => {
    const places = lanes(raptor);
    const widest = Math.max(...places);
    for (const [from, to] of [
      [-1, -0.5],
      [-0.5, 0],
      [0, 0.5],
      [0.5, 1],
    ] as const) {
      const within = places.filter((place) => place >= from * widest && place < to * widest);
      expect(within.length).toBeGreaterThan(ids.length / 6);
    }
  });

  it('reach further out for small dinos, and are the middle for the Brood Mother', () => {
    const reach = (def: EnemyDef) => Math.max(...lanes(def).map(Math.abs));
    expect(reach(compy)).toBeGreaterThan(reach(triceratops) + 0.1);
    expect(reach(triceratops)).toBeGreaterThan(0.05);
    expect(reach(broodMother)).toBe(0);
  });
});

describe.each(levels)('the way of dinos in $name', ({ map: { path }, map }) => {
  const outermost = enemies.map((def) => Math.max(...lanes(def)));
  const places = [0, ...outermost.flatMap((lane) => [lane, -lane])];
  const length = pathLength(path);

  it('goes on without jumps, also in corners', () => {
    for (const aside of places) {
      let last = roadSpot(path, -2, aside);
      for (let distance = -1.98; distance <= length; distance += 0.02) {
        const spot = roadSpot(path, distance, aside);
        expect(Math.hypot(spot.x - last.x, spot.y - last.y)).toBeLessThan(0.04);
        expect(Math.cos(spot.heading - last.heading)).toBeGreaterThan(0.99);
        last = spot;
      }
    }
  });

  it('stays on the road, and near where the rules have the dino', () => {
    const road = dirtRoad(map);
    for (const aside of places) {
      for (let distance = -0.5; distance <= length; distance += 0.05) {
        const spot = roadSpot(path, distance, aside);
        const rules = pointAt(path, distance);
        expect(road.edge(spot.x, spot.y)).toBeLessThan(0.1);
        expect(Math.hypot(spot.x - rules.x, spot.y - rules.y)).toBeLessThan(0.65);
      }
    }
  });
});

it('a dino keeps its place across the road, also when it walks into the village', () => {
  const path = [
    { x: 0, y: 0 },
    { x: 5, y: 0 },
  ];
  const map = { ...valleyLevel.map, id: 'straight', path };
  const waves = [[{ enemy: compy, count: 6, start: 0, interval: 0.3 }]];
  const world = createWorld({ ...valleyLevel, approach: 0, map, waves }, 1);
  applyCommand(world, { type: 'startWave' });
  const effects = new Effects();
  const herd = new Herd(path, effects, new Quaternion(), new Village(map, effects));
  const seen = new Map<number, Set<number>>();
  while (world.lives === valleyLevel.startingLives) {
    stepWorld(world);
    herd.update(world, 1, 1 / 60);
    for (const { id } of world.enemies) {
      const y = herd.positionOf(id)?.y ?? Number.NaN;
      seen.set(id, (seen.get(id) ?? new Set()).add(y));
    }
  }
  expect(seen.size).toBeGreaterThan(4);
  for (const places of seen.values()) expect(places.size).toBe(1);
  expect(new Set([...seen.values()].flatMap((places) => [...places])).size).toBe(seen.size);
  const [first] = seen.get(1) ?? [];
  expect(effects.model.children[0]?.position.z).toBeCloseTo(first ?? Number.NaN);
});
