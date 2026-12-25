import { type EffectName, effectNames, renderEffect } from '../../src/audio/effects';
import { SAMPLE_RATE } from '../../src/audio/mix';
import { levels } from '../../src/data/levels';
import { createRng } from '../../src/sim/rng';
import { STEP_SECONDS } from '../../src/sim/time';
import type { LevelDef } from '../../src/sim/types';
import { applyCommand, createWorld, stepWorld, towerAt } from '../../src/sim/world';
import { Crowd } from '../../src/sound/crowd';
import { cueOf, vary } from '../../src/sound/cues';

const SPEED = 3;
/** The upgrades that attack most often, and lava, which hurts without a sound. */
const towers = [
  ['spear', 'huntingPair', 'huntingParty'],
  ['catapult', 'stoneNet', 'rockslide'],
  ['spear', 'huntingPair', 'huntingParty'],
  ['tar', 'boilingLava', 'volcano'],
];

export interface Battle {
  readonly sound: Float32Array<ArrayBuffer>;
  /** How often each effect was asked for. */
  readonly asked: ReadonlyMap<EffectName, number>;
  /** How often it was played. */
  readonly played: ReadonlyMap<EffectName, number>;
}

/** The effects of the last wave of the last level at triple speed, with this many fully upgraded towers. */
export function soundOfBattle(count: number): Battle {
  const last = levels.at(-1);
  const wave = last?.waves.at(-1);
  if (!last || !wave) throw new Error('There is no last wave');
  // Lives do not run out, so that it is as long as it can be.
  const level: LevelDef = { ...last, waves: [wave], startingMoney: 1e6, startingLives: 1e6 };
  const world = createWorld(level, 1);
  const { width, height } = level.map;
  // Spread over the map, next to the path as often as that happens.
  for (let i = 0; world.towers.length < count && i < width * height; i++) {
    const tile = { x: (i * 5) % width, y: Math.floor((i * 7) / width) % height };
    const [first = '', ...upgrades] = towers[world.towers.length % towers.length] ?? [];
    applyCommand(world, { type: 'buildTower', tower: first, tile });
    const id = towerAt(world, tile)?.id;
    for (const to of upgrades) if (id) applyCommand(world, { type: 'upgradeTower', id, to });
  }

  const crowd = new Crowd();
  const rng = createRng(1);
  const sounds = new Map(effectNames.map((name) => [name, renderEffect(name)]));
  const asked = new Map<EffectName, number>();
  const played = new Map<EffectName, number>();
  const starts: { at: number; rate: number; volume: number; sound: Float32Array }[] = [];
  const increase = (map: Map<EffectName, number>, name: EffectName) =>
    map.set(name, (map.get(name) ?? 0) + 1);
  applyCommand(world, { type: 'startWave' });
  let now = 0;
  for (; world.status === 'wave'; now += STEP_SECONDS / SPEED) {
    for (const event of stepWorld(world)) {
      const cue = cueOf(event);
      const sound = cue && sounds.get(cue.effect);
      if (!cue || !sound) continue;
      increase(asked, cue.effect);
      const volume = crowd.admit(cue.effect, now);
      if (volume === 0) continue;
      increase(played, cue.effect);
      starts.push({
        at: Math.round(now * SAMPLE_RATE),
        rate: cue.pitch * vary(rng()),
        volume,
        sound,
      });
    }
  }
  const sum = new Float32Array(Math.ceil((now + 2) * SAMPLE_RATE));
  for (const { at, rate, volume, sound } of starts) {
    for (let i = 0; i * rate < sound.length; i++) {
      sum[at + i] = (sum[at + i] ?? 0) + volume * (sound[Math.floor(i * rate)] ?? 0);
    }
  }
  return { sound: sum, asked, played };
}
