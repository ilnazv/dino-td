import { isOnMap, isStung } from './combat';
import type { GameEvent } from './events';
import { iceUnder } from './ice';
import { lengthOf } from './path';
import { placeOf } from './shortcut';
import { dinoStats } from './stats';
import { toSteps } from './time';
import type { Call } from './types';
import type { Enemy, World } from './world';

/** Lets every dino honk that has waited long enough. One that is held or stung neither honks nor waits. */
export function honkEnemies(world: World, events: GameEvent[]): void {
  for (const enemy of world.enemies) {
    const { honk } = dinoStats(world, enemy);
    if (!honk || enemy.held > 0 || !isOnMap(enemy) || isStung(world, enemy)) continue;
    enemy.honkIn--;
    if (enemy.honkIn > 0 || iceUnder(world, enemy)) continue;
    enemy.honkIn = toSteps(honk.everySeconds);
    call(world, enemy, honk);
    events.push({ type: 'dinoHonked', enemy: { id: enemy.id, def: enemy.def } });
  }
}

/** Makes a dino stand still to call, unless it slides on ice, and all others near it hurry. */
export function call(
  world: World,
  enemy: Enemy,
  { standsSeconds, radius, fasterPercent, seconds }: Call,
): void {
  if (!iceUnder(world, enemy)) enemy.honking = toSteps(standsSeconds);
  const from = placeOf(world, enemy);
  for (const other of world.enemies) {
    if (other === enemy || !isOnMap(other)) continue;
    const at = placeOf(world, other);
    if (lengthOf(at.x - from.x, at.y - from.y) > radius) continue;
    makeHurry(other, fasterPercent, seconds);
  }
}

/** Makes a dino walk faster for a while, which starts again instead of adding up. What is stronger stays. */
function makeHurry(enemy: Enemy, fasterPercent: number, seconds: number): void {
  if (enemy.hurry && enemy.hurry.fasterPercent > fasterPercent) return;
  enemy.hurry = { fasterPercent, stepsLeft: toSteps(seconds) };
}
