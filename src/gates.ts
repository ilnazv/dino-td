import type { RegionDef } from './sim/types';

/** Who can see a chunk of work: only those who open `/beta`, or every player. */
export type Stage = 'beta' | 'released';

/**
 * Every world has a gate here, by its id, and so has any other chunk of work that players would notice before it is ready.
 * Change `beta` to `released` to put it into the game, only when the user says so. Delete the gate of a chunk that is not a
 * world, and what asks for it, some time after that.
 */
export const gates: Readonly<Record<string, Stage>> = {
  jungle: 'released',
  'great-river': 'released',
  'red-highlands': 'beta',
  'frozen-pass': 'beta',
  ashlands: 'beta',
  hollow: 'beta',
  ending: 'beta',
  ambience: 'beta',
  littleGiants: 'beta',
  levelMusic: 'beta',
  resultMusic: 'beta',
  naturalTowers: 'beta',
  wildDinos: 'beta',
  refinedPots: 'beta',
  // They are stored in the released game too, so that players keep what they earn from now on.
  stars: 'beta',
};

/** Tells whether the version of the game that runs has a chunk of work. */
export type IsOpen = (gate: string) => boolean;

/** The beta has everything. The game has only what is released, so what has no gate is not in it either. */
export const gatesOf =
  (isBeta: boolean, stages = gates): IsOpen =>
  (gate) =>
    isBeta || stages[gate] === 'released';

/** The worlds that a player can get to: all up to the first one that is closed, where the road ends. */
export function openWorlds(worlds: readonly RegionDef[], isOpen: IsOpen): readonly RegionDef[] {
  const closed = worlds.findIndex(({ id }) => !isOpen(id));
  if (closed < 0) return worlds;
  return worlds.slice(0, closed).map((world, i) => {
    if (i < closed - 1) return world;
    const { goesOn: _, ...end } = world;
    return end;
  });
}

/** Whether this page is the beta. The build marks its pages, see `vite.config.ts`. */
export const isBetaPage = (): boolean => document.documentElement.dataset.version === 'beta';
