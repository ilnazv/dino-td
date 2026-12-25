import { describe, expect, it } from 'vitest';
import { soundOfBattle } from '../../scripts/tune/battle';
import { inspect } from '../../scripts/tune/inspect';
import { peakOf } from '../../scripts/tune/measure';
import { effectNames, renderEffect } from '../../src/audio/effects';
import { compy, triceratops } from '../../src/data/enemies';
import { catapult, spearThrower } from '../../src/data/towers';
import { tunes } from '../../src/data/tunes';
import type { EnemyDef, TowerDef } from '../../src/sim/types';
import { Crowd } from '../../src/sound/crowd';
import { cueOf } from '../../src/sound/cues';
import { HEADROOM } from '../../src/sound/output';

describe('effects', () => {
  it.each(effectNames)('%s can be heard, is not distorted and does not click', (name) => {
    const sound = renderEffect(name);
    expect(peakOf(sound)).toBeGreaterThan(0.1);
    expect(peakOf(sound)).toBeLessThan(0.7);
    expect(Math.abs(sound[0] ?? 1)).toBeLessThan(0.02);
    expect(Math.abs(sound.at(-1) ?? 1)).toBeLessThan(0.02);
  });
});

describe('what an event sounds like', () => {
  const tower = (def: TowerDef) => ({ id: 1, def });
  const enemy = (def: EnemyDef) => ({ id: 1, def });

  it('depends on the size of a defeated dino', () => {
    const pitch = (def: EnemyDef) =>
      cueOf({ type: 'dinoDefeated', enemy: enemy(def), tower: tower(catapult), reward: 1 })?.pitch;
    expect(pitch(compy)).toBeGreaterThan(pitch(triceratops) ?? Number.POSITIVE_INFINITY);
  });

  it('is one crash for a stone, however many dinos it hits', () => {
    const hit = (def: TowerDef) =>
      cueOf({ type: 'dinoHit', enemy: enemy(compy), tower: tower(def), harm: 1 });
    expect(hit(spearThrower)?.effect).toBe('hit');
    expect(hit(catapult)).toBeNull();
  });
});

describe('many effects at once', { timeout: 30_000 }, () => {
  it('leave out those of the same kind that come too soon, and play the others more quietly', () => {
    const crowd = new Crowd();
    expect(crowd.admit('defeat', 10)).toBe(1);
    expect(crowd.admit('defeat', 10.01)).toBe(0);
    const second = crowd.admit('defeat', 10.1);
    expect(second).toBeGreaterThan(0);
    expect(second).toBeLessThan(1);
    // Once the first ones are over, it is as loud as at the start.
    expect(crowd.admit('defeat', 11)).toBe(1);
  });

  it('do not keep another kind from being heard', () => {
    const crowd = new Crowd();
    for (let i = 0; i < 100; i++) crowd.admit('throwSpear', 10 + i / 100);
    expect(crowd.admit('lifeLost', 11)).toBe(1);
  });

  it.each([12, 30])('of a battle with %i towers at triple speed stay clear', (towers) => {
    const { sound, asked, played } = soundOfBattle(towers);
    const sum = (counts: ReadonlyMap<string, number>) =>
      [...counts.values()].reduce((a, b) => a + b);
    const seconds = sound.length / 48000;
    expect(sum(asked) / seconds).toBeGreaterThan(60);
    // More than about 25 a second are no longer heard one by one.
    expect(sum(played) / seconds).toBeLessThan(25);
    expect([...played.keys()].sort()).toEqual([...asked.keys()].sort());

    // Also with the loudest music, and both volumes all the way up.
    const music = Math.max(...tunes.flatMap(inspect).map(({ peak }) => peak));
    expect(HEADROOM * (peakOf(sound) + music)).toBeLessThan(1);
  });
});
