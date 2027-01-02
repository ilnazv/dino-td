import {
  type EffectName,
  type EffectOptions,
  effectNames,
  renderEffect,
} from '../../src/audio/effects';
import { type LoopName, loopNames, renderLoop } from '../../src/audio/loops';
import { SAMPLE_RATE } from '../../src/audio/mix';
import { refinedLoop } from '../../src/audio/refinedPots';
import type { Sound } from '../../src/audio/studio/studio';
import { levels } from '../../src/data/levels';
import { pathTiles, tileKey } from '../../src/sim/path';
import { createRng } from '../../src/sim/rng';
import { STEP_SECONDS } from '../../src/sim/time';
import type { LevelDef, Vec2 } from '../../src/sim/types';
import { applyCommand, createWorld, stepWorld, towerAt } from '../../src/sim/world';
import { Crowd } from '../../src/sound/crowd';
import { cueOf, nextVersion, vary } from '../../src/sound/cues';
import { Footsteps } from '../../src/sound/footsteps';
import { FADE_IN, FADE_OUT, loopsOf } from '../../src/sound/spraying';

const SPEED = 3;
/** The upgrades that attack most often. */
const shooting = [
  ['spear', 'huntingPair', 'huntingParty'],
  ['catapult', 'stoneNet', 'rockslide'],
  ['spear', 'huntingPair', 'huntingParty'],
];
/** One for every loop. They reach less far, so they stand next to the path. */
const slowing = [
  ['tar', 'boilingLava'],
  ['tar', 'tarPool', 'tarIdol'],
  ['tar', 'boilingLava', 'volcano'],
  ['tar', 'bitterBrew', 'witchDoctor'],
];

export interface Battle {
  readonly sound: Sound;
  /** How often each effect was asked for. */
  readonly asked: ReadonlyMap<EffectName, number>;
  /** How often it was played. */
  readonly played: ReadonlyMap<EffectName, number>;
  /** The loops that were heard. */
  readonly loops: readonly LoopName[];
}

/** The effects of the last wave of the last level at triple speed, with this many fully upgraded towers. */
export function soundOfBattle(count: number, options: EffectOptions = {}): Battle {
  const last = levels.at(-1);
  const wave = last?.waves.at(-1);
  if (!last || !wave) throw new Error('There is no last wave');
  // Lives do not run out, so that it is as long as it can be.
  const level: LevelDef = { ...last, waves: [wave], startingMoney: 1e6, startingLives: 1e6 };
  const world = createWorld(level, 1);
  const { width, height, path } = level.map;
  const isPath = pathTiles(path);
  const build = ([first = '', ...upgrades]: readonly string[], tile: Vec2) => {
    if (world.towers.length === count) return;
    applyCommand(world, { type: 'buildTower', tower: first, tile });
    const id = towerAt(world, tile)?.id;
    for (const to of upgrades) if (id) applyCommand(world, { type: 'upgradeTower', id, to });
  };
  // Spread over the map.
  const tiles = Array.from({ length: width * height }, (_, i) => ({
    x: (i * 5) % width,
    y: Math.floor((i * 7) / width) % height,
  }));
  const share = Math.floor(count / 4);
  for (const { x, y } of tiles)
    if (world.towers.length < share && isPath.has(tileKey({ x, y: y + 1 })))
      build(slowing[world.towers.length % slowing.length] ?? [], { x, y });
  for (const tile of tiles) build(shooting[world.towers.length % shooting.length] ?? [], tile);

  const crowd = new Crowd(options.wildDinos);
  const footsteps = new Footsteps();
  const rng = createRng(1);
  const sounds = new Map(effectNames.map((name) => [name, renderEffect(name, options)]));
  const versions = new Map<EffectName, number>();
  const loops = loopNames.map((name) => ({
    name,
    sound: options.refinedPots ? refinedLoop(name) : renderLoop(name),
    gains: [] as number[],
  }));
  const asked = new Map<EffectName, number>();
  const played = new Map<EffectName, number>();
  const starts: { at: number; rate: number; volume: number; sound: Sound }[] = [];
  const increase = (map: Map<EffectName, number>, name: EffectName) =>
    map.set(name, (map.get(name) ?? 0) + 1);
  applyCommand(world, { type: 'startWave' });
  let now = 0;
  for (; world.status === 'wave'; now += STEP_SECONDS / SPEED) {
    const effects = stepWorld(world).map(cueOf);
    if (footsteps.heard(world)) effects.push('bossStep');
    for (const effect of effects) {
      const choice = effect && sounds.get(effect);
      if (!effect || !choice) continue;
      increase(asked, effect);
      const volume = crowd.admit(
        effect,
        now,
        Math.max(...choice.map((v) => ('left' in v ? v.left : v).length)) / SAMPLE_RATE,
      );
      if (volume === 0) continue;
      increase(played, effect);
      const version = nextVersion(choice.length, versions.get(effect), rng());
      versions.set(effect, version);
      starts.push({
        at: Math.round(now * SAMPLE_RATE),
        rate: vary(rng()),
        volume,
        sound: choice[version] ?? new Float32Array(),
      });
    }
    const gains = loopsOf(world);
    for (const loop of loops) loop.gains.push(gains.get(loop.name) ?? 0);
  }
  const mix = (side: 'left' | 'right') => {
    const sum = new Float32Array(Math.ceil((now + 2) * SAMPLE_RATE));
    for (const { at, rate, volume, sound: source } of starts) {
      const sound = 'left' in source ? source[side] : source;
      for (let i = 0; i * rate < sound.length; i++) {
        sum[at + i] = (sum[at + i] ?? 0) + volume * (sound[Math.floor(i * rate)] ?? 0);
      }
    }
    const samplesPerStep = (STEP_SECONDS / SPEED) * SAMPLE_RATE;
    for (const { sound: source, gains } of loops) {
      const sound = 'left' in source ? source[side] : source;
      let gain = 0;
      for (let i = 0; i < sum.length; i++) {
        const wanted = gains[Math.floor(i / samplesPerStep)] ?? 0;
        gain += ((wanted - gain) * 3) / ((wanted > gain ? FADE_IN : FADE_OUT) * SAMPLE_RATE);
        sum[i] = (sum[i] ?? 0) + gain * (sound[i % sound.length] ?? 0);
      }
    }
    return sum;
  };
  const left = mix('left');
  return {
    sound:
      loops.some(({ sound }) => 'left' in sound) || starts.some(({ sound }) => 'left' in sound)
        ? { left, right: mix('right') }
        : left,
    asked,
    played,
    loops: loops.filter(({ gains }) => gains.some((one) => one > 0)).map(({ name }) => name),
  };
}
