import { describe, expect, it } from 'vitest';
import { soundOfBattle } from '../../scripts/tune/battle';
import { inspect } from '../../scripts/tune/inspect';
import { clicksAtLoop, loudnessOf, peakOf } from '../../scripts/tune/measure';
import { effectNames, renderEffect, versionsOf } from '../../src/audio/effects';
import { loopNames, renderLoop } from '../../src/audio/loops';
import { SAMPLE_RATE } from '../../src/audio/mix';
import { refinedLoop } from '../../src/audio/refinedPots';
import { channelsOf } from '../../src/audio/studio/studio';
import { rise } from '../../src/audio/waves';
import { hasWildSound } from '../../src/audio/wildSounds';
import { compy, enemies } from '../../src/data/enemies';
import { valleyLevel } from '../../src/data/levels';
import { catapult, spearThrower, tarSprayer, towers } from '../../src/data/towers';
import { tunes } from '../../src/data/tunes';
import { formsOf } from '../../src/sim/forms';
import { createRng } from '../../src/sim/rng';
import type { EnemyDef, LevelDef, TowerDef } from '../../src/sim/types';
import { applyCommand, createWorld, stepWorld } from '../../src/sim/world';
import { Crowd } from '../../src/sound/crowd';
import { cueOf, nextVersion } from '../../src/sound/cues';
import { HEADROOM } from '../../src/sound/output';
import { loopsOf, loopsOfTowers } from '../../src/sound/spraying';

describe('effects', () => {
  it('keeps all 75 wild dino takes distinct, stereo and free of clipping', () => {
    const energies = new Set<number>();
    for (const name of effectNames.filter(hasWildSound)) {
      const takes = renderEffect(name, { wildDinos: true });
      expect(takes).toHaveLength(name.endsWith('Defeat') ? 3 : 1);
      for (const take of takes) {
        const sides = channelsOf(take);
        expect(sides).toHaveLength(2);
        for (const side of sides) {
          const peak = peakOf(side);
          expect(peak).toBeGreaterThan(0.02);
          expect(peak).toBeLessThan(0.66);
          expect(Math.abs(side[0] ?? 1)).toBeLessThan(0.01);
          expect(Math.abs(side.at(-1) ?? 1)).toBeLessThan(0.01);
        }
        energies.add(sides[0].reduce((energy, v) => energy + v * v, 0));
      }
    }
    expect(energies.size).toBe(75);
  });
  it('counts overlapping calls for their rendered duration', () => {
    const crowd = new Crowd(true);
    expect(crowd.admit('triceratopsDefeat', 0, 0.97)).toBeGreaterThan(0);
    expect(crowd.admit('triceratopsDefeat', 0.4, 0.97)).toBeGreaterThan(0);
    expect(crowd.admit('triceratopsDefeat', 0.9, 0.97)).toBe(0);
    expect(crowd.admit('triceratopsDefeat', 1, 0.97)).toBeGreaterThan(0);
  });
  it.each(['throwSpear', 'throwStone', 'hit', 'crash'] as const)(
    '%s keeps its timing across three different stereo takes in beta',
    (name) => {
      const original = renderEffect(name);
      expect(original).toHaveLength(1);
      const takes = renderEffect(name, { naturalTowers: true });
      expect(takes).toHaveLength(3);
      const peaks = new Set<number>();
      for (const take of takes) {
        const channels = channelsOf(take);
        expect(channels).toHaveLength(2);
        for (const side of channels) {
          expect(side.length).toBe(Math.round((versionsOf(name)[0]?.seconds ?? 0) * SAMPLE_RATE));
          expect(peakOf(side)).toBeLessThan(0.7);
          expect(Math.abs(side.at(-1) ?? 1)).toBeLessThan(0.02);
        }
        peaks.add(peakOf(channels[0]));
      }
      expect(peaks.size).toBe(3);
    },
  );
  it.each(effectNames)('%s preserves each sample of the original mono voices', (name) => {
    const rendered = renderEffect(name);
    versionsOf(name).forEach(({ seconds, play }, i) => {
      const voice = play(createRng(1));
      if (typeof voice !== 'function') return;
      const actual = rendered[i];
      if (!(actual instanceof Float32Array)) throw new Error('Mono effect became stereo');
      expect(actual.length).toBe(Math.round(seconds * SAMPLE_RATE));
      expect(
        actual.findIndex((value, index) => {
          const t = index / SAMPLE_RATE;
          return value !== Math.fround(voice(t) * rise(seconds - t, 0.03));
        }),
      ).toBe(-1);
    });
  });
  it.each(effectNames)('%s can be heard, is not distorted and does not click', (name) => {
    for (const sound of renderEffect(name).flatMap(channelsOf)) {
      expect(peakOf(sound)).toBeGreaterThan(0.1);
      expect(peakOf(sound)).toBeLessThan(0.7);
      expect(Math.abs(sound[0] ?? 1)).toBeLessThan(0.02);
      expect(Math.abs(sound.at(-1) ?? 1)).toBeLessThan(0.02);
    }
  });

  it.each(loopNames)('%s can be repeated without a click, and stays in the background', (name) => {
    const sound = renderLoop(name);
    expect(clicksAtLoop(sound)).toBe(false);
    expect(loudnessOf(sound)).toBeGreaterThan(-37);
    expect(loudnessOf(sound)).toBeLessThan(-27);
    const { left, right } = refinedLoop(name);
    expect(left.some((v, i) => v !== right[i])).toBe(true);
    const original = loudnessOf(sound);
    for (const channel of [left, right]) {
      expect(channel.length).toBe(sound.length);
      expect(clicksAtLoop(channel)).toBe(false);
      expect(peakOf(channel)).toBeLessThan(0.3);
      expect(Math.abs(loudnessOf(channel) - original)).toBeLessThan(0.3);
    }
  });
});

describe('what an event sounds like', () => {
  const tower = (def: TowerDef) => ({ id: 1, def });
  const enemy = (def: EnemyDef) => ({ id: 1, def });

  it('is a call of its own for every kind of dino, in several versions', () => {
    const calls = enemies.map((def) =>
      cueOf({ type: 'dinoDefeated', enemy: enemy(def), tower: tower(catapult), reward: 1 }),
    );
    expect(new Set(calls).size).toBe(enemies.length);
    for (const call of calls) expect(call && renderEffect(call).length).toBeGreaterThanOrEqual(3);
  });

  it('is never the same version twice in a row, and every version comes up', () => {
    const rng = createRng(1);
    const heard = [nextVersion(4, undefined, rng())];
    for (let i = 0; i < 100; i++) heard.push(nextVersion(4, heard.at(-1), rng()));
    expect(heard.some((version, i) => version === heard[i + 1])).toBe(false);
    expect([...new Set(heard)].sort()).toEqual([0, 1, 2, 3]);
    expect(nextVersion(1, 0, rng())).toBe(0);
  });

  it('is one crash for a stone, however many dinos it hits', () => {
    const hit = (def: TowerDef) =>
      cueOf({ type: 'dinoHit', enemy: enemy(compy), tower: tower(def), harm: 1 });
    expect(hit(spearThrower)).toBe('hit');
    expect(hit(catapult)).toBeNull();
  });
});

describe('towers that slow dinos', () => {
  it('all have a sound, and no other tower has one', () => {
    const slowing = towers.flatMap(formsOf).filter(({ attack }) => attack.kind === 'slow');
    expect(Object.keys(loopsOfTowers).sort()).toEqual(slowing.map(({ id }) => id).sort());
  });

  it('are heard while a dino is in range, but not during a pause', () => {
    const level: LevelDef = {
      ...valleyLevel,
      startingMoney: 1000,
      waves: [[{ enemy: compy, count: 1, start: 0, interval: 1 }]],
    };
    const world = createWorld(level, 1);
    const [start = { x: 0, y: 0 }] = level.map.path;
    const tile = { x: start.x + 1, y: start.y + 1 };
    applyCommand(world, { type: 'buildTower', tower: tarSprayer.id, tile });
    expect(world.towers).toHaveLength(1);
    applyCommand(world, { type: 'startWave' });
    expect(loopsOf(world).size).toBe(0);

    const heard: boolean[] = [];
    while (world.status === 'wave') {
      stepWorld(world);
      const now = loopsOf(world).has('tar');
      if (now && !heard.at(-1)) {
        applyCommand(world, { type: 'togglePause' });
        expect(loopsOf(world).size).toBe(0);
        applyCommand(world, { type: 'togglePause' });
      }
      if (now !== heard.at(-1)) heard.push(now);
    }
    // Silent until it comes near, and again once it has gone.
    expect(heard).toEqual([false, true, false]);
  });
});

describe('many effects at once', { timeout: 90_000 }, () => {
  it('leave out those of the same kind that come too soon, and play the others more quietly', () => {
    const crowd = new Crowd();
    expect(crowd.admit('compyDefeat', 10)).toBe(1);
    expect(crowd.admit('compyDefeat', 10.01)).toBe(0);
    const second = crowd.admit('compyDefeat', 10.15);
    expect(second).toBeGreaterThan(0);
    expect(second).toBeLessThan(1);
    // Once the first ones are over, it is as loud as at the start.
    expect(crowd.admit('compyDefeat', 11)).toBe(1);
  });

  it('get rarer and quieter the more is heard, but a few are left alone', () => {
    const [calm, busy] = [new Crowd(), new Crowd()];
    const others = ['throwStone', 'crash', 'stamp', 'raptorDefeat', 'triceratopsDefeat'] as const;
    for (const effect of others) busy.admit(effect, 10);
    expect(calm.admit('hit', 10)).toBe(1);
    expect(busy.admit('hit', 10)).toBeLessThan(1);
    expect(calm.admit('hit', 10.3)).toBeGreaterThan(0);
    expect(busy.admit('hit', 10.3)).toBe(0);
    // The player's own actions are always heard in full.
    expect(busy.admit('build', 10.3)).toBe(1);
  });

  it('do not keep another kind from being heard', () => {
    const crowd = new Crowd();
    for (let i = 0; i < 100; i++) crowd.admit('throwSpear', 10 + i / 100);
    expect(crowd.admit('lifeLost', 11)).toBe(1);
  });

  it.each([
    [12, false],
    [30, false],
    [12, true],
    [30, true],
  ] as const)('stay clear at triple speed with %i towers and beta=%s', (towers, beta) => {
    const { sound, asked, played, loops } = soundOfBattle(towers, {
      naturalTowers: beta,
      wildDinos: beta,
      refinedPots: beta,
    });
    const sum = (counts: ReadonlyMap<string, number>) =>
      [...counts.values()].reduce((a, b) => a + b);
    const channels = channelsOf(sound);
    const seconds = channels[0].length / 48000;
    expect(sum(asked) / seconds).toBeGreaterThan(30);
    // 23 a second were too intense for a player.
    expect(sum(played) / seconds).toBeLessThan(10);
    // The calmest music of a level is at -20, and a fight should not be louder.
    for (const channel of channels) expect(loudnessOf(channel)).toBeLessThan(-21);
    expect([...played.keys()].sort()).toEqual([...asked.keys()].sort());
    if (towers === 30) expect(loops).toEqual(loopNames);

    // Also with the loudest music, and both volumes all the way up.
    const music = Math.max(...tunes.flatMap(inspect).map(({ peak }) => peak));
    // Reserve room for the quieter mix of landscape, birds and flooded water during a wave.
    expect(HEADROOM * (Math.max(...channels.map(peakOf)) + music + 0.35 / 2)).toBeLessThan(1);
  });
});
