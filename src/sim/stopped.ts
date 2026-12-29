import { CLICKS_TO_BREAK } from '../data/ice';
import { thawOn } from './cold';
import type { GameEvent } from './events';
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
  /** How often the player has clicked on the ice, if ever. */
  clicks?: number;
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

/** The share of the ice around a tower that is left after so many clicks. */
export const iceLeft = (clicks: number): number => 1 - clicks / CLICKS_TO_BREAK;

/** Breaks some ice off a frozen tower, which is free after the last click. New ice over the old is whole again. */
export function chipIce(world: World, id: number, events: GameEvent[]): void {
  const tower = world.towers.find((each) => each.id === id);
  if (tower?.stopped?.by !== 'ice') return;
  const clicks = (tower.stopped.clicks ?? 0) + 1;
  if (clicks < CLICKS_TO_BREAK) tower.stopped.clicks = clicks;
  else tower.stopped = null;
  events.push({ type: 'iceChipped', tower: { id, def: tower.def } });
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
