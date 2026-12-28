import { ashPlants } from './ashlands/plants';
import { highlandPlants } from './highlands/plants';
import type { Species } from './jungle/foliage';
import { passPlants } from './pass/plants';

/** A plant or rock of a later world: how to build it, how high it gets around a level, and its height per radius. */
export interface WorldPlant extends Species {
  readonly low: number;
  readonly high: number;
  readonly slim: number;
}

/** What the worlds after the river brought along, by its kind. Each has its table in a file of its own. */
export const worldPlants = {
  ...highlandPlants,
  ...passPlants,
  ...ashPlants,
} as const satisfies Record<string, WorldPlant>;

export type WorldKind = keyof typeof worldPlants;
