import { thawOn } from './cold';
import { isFlooded } from './flood';
import { toSteps } from './time';
import type { Tower, World } from './world';
import type { TowerView, WorldView } from './worldView';

/** What stopped a tower. Decides only how it is shown, and what the player is told. */
export type StopCause = 'blow' | 'ice' | 'fright';

/** What keeps a tower from working for a while. */
export interface Stop {
  readonly by: StopCause;
  stepsLeft: number;
}

/** Whether a tower does nothing right now: no shots, no tar, no brew, and it does not reload. */
export function isStopped(world: WorldView, tower: Pick<TowerView, 'tile' | 'stopped'>): boolean {
  return tower.stopped !== null || isFlooded(world, tower);
}

/** The towers that work. */
export function workingTowers(world: World): readonly Tower[] {
  return world.towers.filter((tower) => !isStopped(world, tower));
}

/** Stops a tower for a while. Two stops do not add up: the one that lasts longer counts. */
export function stopTower(tower: Tower, by: StopCause, seconds: number): void {
  const stepsLeft = toSteps(seconds);
  if (tower.stopped && tower.stopped.stepsLeft >= stepsLeft) return;
  tower.stopped = { by, stepsLeft };
}

/** Lets a heavy blow hit a tower. Ice around it takes the blow and breaks, so the tower is free. */
export function strikeTower(tower: Tower, seconds: number): void {
  if (tower.stopped?.by === 'ice') tower.stopped = null;
  else stopTower(tower, 'blow', seconds);
}

/** Lets time pass for every tower that is stopped. Ice melts faster where it is warm. */
export function wakeTowers(world: World): void {
  for (const tower of world.towers) {
    const { stopped, tile } = tower;
    if (!stopped) continue;
    stopped.stepsLeft -= stopped.by === 'ice' ? thawOn(world, tile) : 1;
    if (stopped.stepsLeft <= 0) tower.stopped = null;
  }
}
