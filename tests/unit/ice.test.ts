import { describe, expect, it } from 'vitest';
import {
  ankylosaurus,
  broodMother,
  coelophysis,
  compy,
  cryolophosaurus,
  dilophosaurus,
  parasaurolophus,
  pteranodon,
  triceratops,
} from '../../src/data/enemies';
import { ice } from '../../src/data/ice';
import { towers } from '../../src/data/towers';
import { iceTrial } from '../../src/data/trials';
import { iceAt, iceUnder } from '../../src/sim/ice';
import { loadWorld, saveWorld } from '../../src/sim/save';
import { toSteps } from '../../src/sim/time';
import type { EnemyDef, IceDef, LevelDef, TowerDef, Vec2 } from '../../src/sim/types';
import {
  applyCommand,
  canBuild,
  createWorld,
  type Enemy,
  isOver,
  stepWorld,
  type World,
} from '../../src/sim/world';

const formsOf = (def: TowerDef): TowerDef[] => [def, ...(def.upgrades ?? []).flatMap(formsOf)];
const tower = (id: string): TowerDef => {
  const found = towers.flatMap(formsOf).find((def) => def.id === id);
  if (!found) throw new Error(`There is no ${id}`);
  return found;
};
const [spear, tar, deepTar] = [tower('spear'), tower('tar'), tower('tarPool')];
const forms = towers.flatMap(formsOf);
const idol = forms.find(({ attack }) => attack.kind === 'slow' && attack.holds) as TowerDef;
const quake = forms.find(({ attack }) => attack.kind === 'lobbed' && attack.throwsBack) as TowerDef;

/** A straight road, frozen from 6 to 14 tiles along it, or with nothing on it at all. */
function start(enemy: EnemyDef, count = 1, frozen: IceDef | null = ice, more = compy): World {
  const waves = [
    [
      { enemy, count, start: 0, interval: 0.5 },
      { enemy: more, count: more === compy ? 0 : 1, start: 0, interval: 1 },
    ],
  ];
  const river = {
    line: [
      { x: 6.5, y: 3 },
      { x: 13.5, y: 3 },
    ],
    width: 1,
  };
  const level: LevelDef = {
    ...iceTrial,
    approach: 0,
    startingMoney: 100_000,
    // So that the game goes on until all of them are through.
    startingLives: 1000,
    towers: forms,
    waves,
    waveRewards: [],
    map: {
      id: 'frozen',
      width: 24,
      height: 7,
      path: [
        { x: 0, y: 3 },
        { x: 23, y: 3 },
      ],
      ...(frozen ? { river: { ...river, ice: frozen } } : {}),
    },
  };
  const world = createWorld(level, 1);
  applyCommand(world, { type: 'startWave' });
  while (world.enemies.length < 1) stepWorld(world);
  return world;
}

const build = (world: World, def: TowerDef, tile: Vec2) =>
  applyCommand(world, { type: 'buildTower', tower: def.id, tile });
const tough = (def: EnemyDef): EnemyDef => ({ ...def, health: 1e9, armor: 0 });

function first(world: World): Enemy {
  const [enemy] = world.enemies;
  if (!enemy) throw new Error('There is no dino');
  return enemy;
}

/** Puts the first dino there, and lets one step pass. */
function stepAt(world: World, distance: number): Enemy {
  const enemy = first(world);
  enemy.distance = distance;
  stepWorld(world);
  return enemy;
}

describe('ice', () => {
  it('is only where the road crosses the frozen river', () => {
    const world = start(triceratops);
    const on = [3, 5.9, 6.1, 10, 13.9, 14.1].map(
      (distance) =>
        iceUnder(world, { def: triceratops, distance, sideTrack: null, falling: 0 }) !== null,
    );
    expect(on).toEqual([false, false, true, true, true, false]);
    expect(
      iceUnder(start(triceratops, 1, null), {
        def: triceratops,
        distance: 10,
        sideTrack: null,
        falling: 0,
      }),
    ).toBeNull();
  });

  it('has nothing built on it, and does not wash off tar', () => {
    const world = start(tough(triceratops));
    expect(iceTrial.map.river?.ice).toBeDefined();
    const trial = createWorld(iceTrial, 1);
    const frozen = { x: 3, y: 1 };
    expect(iceAt(iceTrial.map, frozen)).not.toBeNull();
    expect(canBuild(trial, spear.id, frozen)).toBe(false);
    build(world, deepTar, { x: 5, y: 2 });
    stepAt(world, 5);
    expect(stepAt(world, 13).tar).not.toBeNull();
  });

  it('makes tar slow dinos half as much, also tar that sticks to them', () => {
    for (const def of [tar, deepTar]) {
      const slow = [null, ice].map((frozen) => {
        const world = start(tough(triceratops), 1, frozen);
        build(world, def, { x: 10, y: 2 });
        return stepAt(world, 10).slowPercent;
      });
      expect(slow[0]).toBeGreaterThan(0);
      expect(slow[1]).toBeCloseTo((slow[0] ?? 0) / 2);
    }
    const world = start(tough(triceratops));
    build(world, deepTar, { x: 5, y: 2 });
    const before = stepAt(world, 5).slowPercent;
    expect(stepAt(world, 13).slowPercent).toBeCloseTo(before / 2);
  });

  it('halves the time for which a Tar idol holds them', () => {
    const [ground, onIce] = [null, ice].map((frozen) => {
      const world = start(tough(triceratops), 1, frozen);
      build(world, idol, { x: 10, y: 2 });
      first(world).distance = 9.5;
      let steps = 0;
      for (let i = 0; i < toSteps(3); i++) {
        stepWorld(world);
        if (first(world).held > 0) steps++;
      }
      return steps;
    });
    expect(ground).toBeGreaterThan(10);
    expect(Math.abs((onIce ?? 0) - (ground ?? 0) / 2)).toBeLessThanOrEqual(1);
  });

  it('lets a quake throw them back twice as far', () => {
    const [ground, onIce] = [null, ice].map((frozen) => {
      const world = start({ ...tough(triceratops), speed: 0.001 }, 1, frozen);
      build(world, quake, { x: 10, y: 1 });
      first(world).distance = 10;
      for (let i = 0; i < 1200 && first(world).thrownBack === 0; i++) stepWorld(world);
      return first(world).thrownBack;
    });
    expect(ground).toBeGreaterThan(0);
    expect(onIce).toBeCloseTo(2 * (ground ?? 0));
  });

  it('lets no dino stand still for a skill, which waits until the ice ends', () => {
    const kinds = [
      dilophosaurus,
      parasaurolophus,
      cryolophosaurus,
      ankylosaurus,
      broodMother,
      coelophysis,
    ];
    for (const kind of kinds) {
      const standsOn = (frozen: IceDef | null) => {
        const def = { ...tough(kind), speed: 0.4, boss: undefined };
        const world = start(def, 1, frozen, kind === coelophysis ? triceratops : compy);
        for (const x of [6, 9, 12, 15]) build(world, { ...tar }, { x, y: 1 });
        const enemy = first(world);
        enemy.distance = 6.6;
        if (kind === coelophysis)
          world.bones.push({
            id: 999,
            def: compy,
            distance: 8,
            sideTrack: null,
            bareIn: 0,
            stepsLeft: 1e6,
            eater: null,
          });
        const seen = { ice: false, ground: false };
        for (let i = 0; i < toSteps(60); i++) {
          stepWorld(world);
          if (!world.enemies.includes(enemy)) break;
          const { honking, laying, aiming, swinging, eating } = enemy;
          if (honking + laying + aiming + swinging + eating === 0) continue;
          if (iceUnder(world, enemy)) seen.ice = true;
          else seen.ground = true;
        }
        return seen;
      };
      expect(standsOn(null).ground, kind.name).toBe(true);
      expect(standsOn(ice).ice, kind.name).toBe(false);
    }
  });

  it('is nothing to a dino in the air', () => {
    const under = (def: EnemyDef, falling = 0) => {
      const world = start(def);
      stepWorld(world);
      const enemy = first(world);
      [enemy.distance, enemy.falling] = [9, falling];
      return iceUnder(world, enemy);
    };
    expect(under(triceratops)).toBe(ice);
    expect(under(triceratops, 5)).toBeNull();
    expect(under(pteranodon)).toBeNull();
  });

  it('goes on in the same way in a saved game', () => {
    const world = start(tough(triceratops), 3);
    build(world, quake, { x: 10, y: 1 });
    first(world).distance = 9;
    for (let i = 0; i < 400; i++) stepWorld(world);
    const copy = loadWorld(world.level, JSON.parse(JSON.stringify(saveWorld(world))));
    for (let i = 0; i < 400; i++) for (const each of [world, copy]) stepWorld(each);
    expect(saveWorld(copy)).toEqual(saveWorld(world));
  });
});

it('holds no herd forever, however many Quake trebuchets and Tar idols stand next to it', () => {
  const world = start(tough(triceratops), 12);
  for (let x = 4; x <= 16; x++) build(world, x % 2 ? quake : idol, { x, y: 1 });
  expect(world.towers).toHaveLength(13);
  for (let i = 0; i < toSteps(240) && !isOver(world); i++) stepWorld(world);
  expect(world.enemies).toHaveLength(0);
  expect(world.lives).toBe(1000 - 12 * triceratops.livesLost);
});
