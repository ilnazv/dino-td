import type { Landmark } from '../jungle/landmarks';

/** What stands at the places of the Hollow's levels, by the level's id. */
export const hollowLandmarks: Readonly<Record<string, Landmark>> = {
  // The last burnt trees and black rock on one side, and the first mushrooms and crystals on the other.
  'the-way-down': {
    things: [],
    plants: [
      ['burntTree', -1.05, -0.3, 1.9, 0.2],
      ['basalt', -0.5, -0.95, 1.3, 0.5],
      ['obsidian', -1, 0.6, 0.5, 0.7],
      ['glowcap', 0.75, -0.75, 2, 0.4],
      ['glowcap', 0.1, 0.05, 1.1, 0.8],
      ['crystal', 1.15, 0.1, 0.9, 0.3],
      ['littleCaps', -0.25, 0.75, 0.5, 0.6],
      ['glowFern', 0.6, 0.85, 0.5, 0.1],
    ],
  },
};
