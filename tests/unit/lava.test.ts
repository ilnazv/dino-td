import { Quaternion } from 'three';
import { describe, expect, it } from 'vitest';
import { stegosaurus, triceratops } from '../../src/data/enemies';
import { tarSprayer } from '../../src/data/towers';
import { Effects } from '../../src/render/effects';
import { Herd } from '../../src/render/herd';
import { Village } from '../../src/render/themes/jungle/village';
import { loadWorld, saveWorld } from '../../src/sim/save';
import { applyCommand, stepWorld, type World } from '../../src/sim/world';
import { fight } from './helpers/fight';

const boilingLava = tarSprayer.upgrades[1];
const [volcano] = boilingLava.upgrades;
const AT = { x: 7, y: 0 };

function step(world: World, steps: number): void {
  for (let i = 0; i < steps; i++) stepWorld(world);
}

const lost = (world: World) => world.enemies.map(({ def, health }) => def.health - health);

describe('lava', () => {
  it.each([boilingLava, volcano])(
    'of $name burns all in range through their armor, and slows them',
    (def) => {
      const harm = def.attack.burns + def.attack.burnsMore;
      expect(triceratops.armor).toBeGreaterThan(0);
      const world = fight(def, AT, [5.5, 5.2, 2]);
      step(world, 60);
      expect(lost(world)).toEqual([expect.closeTo(harm), expect.closeTo(harm), 0]);
      expect(world.enemies.map(({ burning }) => burning)).toEqual([harm, harm, 0]);
      expect(world.enemies.map(({ slowPercent }) => slowPercent)).toEqual([40, 40, 0]);
    },
  );

  it('burns hotter for each other dino in it, of any kind and also behind plates', () => {
    const { burns, burnsMore } = boilingLava.attack;
    const world = fight(boilingLava, AT, [5.8, 5.5, 5.2, 2]);
    const [, second] = world.enemies;
    if (second) Object.assign(second, { def: stegosaurus, plates: 6 });
    step(world, 1);
    const hot = burns + 2 * burnsMore;
    expect(world.enemies.map(({ burning }) => burning)).toEqual([hot, hot, hot, 0]);
    if (second) second.distance = 1;
    step(world, 1);
    const cooler = burns + burnsMore;
    expect(world.enemies.map(({ burning }) => burning)).toEqual([cooler, 0, cooler, 0]);
  });

  it('stops as soon as a dino has left', () => {
    const world = fight(volcano, AT, [5.5]);
    step(world, 30);
    const [dino] = world.enemies;
    if (dino) dino.distance = 1;
    const before = lost(world);
    step(world, 60);
    expect(lost(world)).toEqual(before);
    expect(dino?.burning).toBe(0);
  });

  it('does not add up: the strongest one burns', () => {
    const world = fight(boilingLava, AT, [5.5]);
    applyCommand(world, { type: 'buildTower', tower: boilingLava.id, tile: { x: 7, y: 1 } });
    const [, second] = world.towers;
    step(world, 60);
    expect(lost(world)[0]).toBeCloseTo(boilingLava.attack.burns);
    if (second) second.def = volcano;
    step(world, 60);
    expect(lost(world)[0]).toBeCloseTo(boilingLava.attack.burns + volcano.attack.burns);
  });

  it('pays for the dinos it defeats', () => {
    const world = fight(volcano, AT, [5.5], { ...triceratops, health: 0.5 });
    const { money } = world;
    const events = Array.from({ length: 20 }, () => stepWorld(world)).flat();
    expect(events).toMatchObject([
      { type: 'dinoDefeated', tower: { id: 1 }, reward: triceratops.reward },
      { type: 'waveEnded' },
    ]);
    expect(world.money).toBe(money + triceratops.reward);
  });

  it('goes on the same way in a saved game', () => {
    const world = fight(volcano, AT, [5.5, 5]);
    step(world, 30);
    const loaded = loadWorld(world.level, JSON.parse(JSON.stringify(saveWorld(world))));
    for (const each of [world, loaded]) step(each, 60);
    expect(saveWorld(loaded)).toEqual(saveWorld(world));
  });

  it('is drawn as flames that rise from dinos, which drip no tar', () => {
    const world = fight(volcano, AT, [5.5], { ...triceratops, health: 1000 });
    const { map } = world.level;
    const effects = new Effects();
    const herd = new Herd(map.path, effects, new Quaternion(), new Village(map, effects));
    const flames = () => {
      let count = 0;
      herd.fumes.model.traverse((part) => {
        if ('count' in part) count += Number(part.count);
      });
      return count;
    };
    herd.update(world, 1, 1 / 60);
    expect(flames()).toBe(0);
    for (let i = 0; i < 60; i++) {
      stepWorld(world);
      herd.update(world, 1, 1 / 60);
    }
    expect(flames()).toBeGreaterThan(5);
    expect(effects.model.children).toEqual([]);
  });
});
