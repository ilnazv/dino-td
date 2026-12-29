import { ashPlants } from './ashlands/plants';
import { highlandPlants } from './highlands/plants';
import { hollowPlants } from './hollow/plants';
import type { Species } from './jungle/foliage';
import type { Rgb } from './jungle/painting';
import { passPlants } from './pass/plants';

/** A plant or rock of a later world: how to build it, how high it gets around a level, and its height per radius. */
export interface WorldPlant extends Species {
  readonly low: number;
  readonly high: number;
  readonly slim: number;
  /** The colour of the light that falls on the ground around it. */
  readonly light?: Rgb;
}

/** What the worlds after the river brought along, by its kind. Each has its table in a file of its own. */
export const worldPlants = {
  ...highlandPlants,
  ...ashPlants,
  ...ashPlants,
  ...passPlants,
  ...hollowPlants,
} as const satisfies Record<string, WorldPlant>;

export type WorldKind = keyof typeof worldPlants;

/** The light that a plant gives, if it is one that glows. */
export function lightOf(kind: string): Rgb | undefined {
  const all: Readonly<Record<string, WorldPlant>> = worldPlants;
  return all[kind]?.light;
}
