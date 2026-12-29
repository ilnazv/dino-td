import { isInAir } from './air';
import { isOnMap } from './combat';
import { isBelow } from './dig';
import type { GameEvent } from './events';
import { lengthOf } from './path';
import { placeOf } from './shortcut';
import { dinoStats } from './stats';
import { toSteps } from './time';
import type { GeyserDef } from './types';
import type { World } from './world';
import type { WorldView } from './worldView';

export type GeyserStage = 'calm' | 'bubbles' | 'steams';

/** What a geyser does now, and how much of that is over, from 0 to 1. It blows at the end of the steam. */
export interface GeyserState {
  readonly stage: GeyserStage;
  readonly share: number;
}

const CALM: GeyserState = { stage: 'calm', share: 0 };

/** Steps until it blows next, or 0 if it blows now, counted from when the first dinos came. */
function stepsLeft({ level, waveStep }: WorldView, { firstAfterSeconds }: GeyserDef): number {
  const every = toSteps(level.map.geysers?.everySeconds ?? 1);
  const left = toSteps(firstAfterSeconds) - waveStep;
  return left >= 0 ? left : (every - (-left % every)) % every;
}

/** Between waves it is calm, and its count starts again. */
export function geyserState(world: WorldView, geyser: GeyserDef): GeyserState {
  const { geysers } = world.level.map;
  if (!geysers || world.status !== 'wave') return CALM;
  const left = stepsLeft(world, geyser);
  const [bubbles, steams] = [toSteps(geysers.bubblesSeconds), toSteps(geysers.steamsSeconds)];
  if (left === 0) return CALM;
  if (left <= steams) return { stage: 'steams', share: 1 - left / steams };
  if (left <= steams + bubbles) return { stage: 'bubbles', share: 1 - (left - steams) / bubbles };
  return CALM;
}

/**
 * Lets every geyser blow when it is time, which throws back the dinos on it, but never a boss, one in its tunnel or one in
 * the air or one
 * in the air. One that a geyser or a quake has just thrown back stands firm for a while, so that no herd is held forever.
 */
export function blowGeysers(world: World, events: GameEvent[]): void {
  const { geysers } = world.level.map;
  for (const enemy of world.enemies) if (enemy.firm > 0) enemy.firm--;
  if (!geysers) return;
  for (const geyser of geysers.places) {
    if (stepsLeft(world, geyser) > 0) continue;
    const { tile } = geyser;
    events.push({ type: 'geyserBlew', tile });
    for (const enemy of world.enemies) {
      if (enemy.firm > 0 || !isOnMap(enemy) || dinoStats(world, enemy).boss) continue;
      if (isBelow(world, enemy) || isInAir(world, enemy)) continue;
      const { x, y } = placeOf(world, enemy);
      if (lengthOf(x - tile.x, y - tile.y) > geysers.radius) continue;
      enemy.thrownBack = Math.max(enemy.thrownBack, geysers.throwsBack);
      enemy.firm = toSteps(geysers.firmSeconds);
    }
  }
}
