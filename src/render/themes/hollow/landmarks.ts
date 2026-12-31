import type { Landmark } from '../jungle/landmarks';
import { hut } from './boneHut';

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
  // Black rock that is left from the lava, and the forest already around it.
  'last-embers': {
    things: [],
    plants: [
      ['basalt', -0.95, -0.4, 1.4, 0.3],
      ['obsidian', -0.35, -0.95, 0.7, 0.6],
      ['obsidian', 0.95, 0.55, 0.45, 0.2],
      ['glowcap', 0.5, -0.9, 1.6, 0.7],
      ['nightPalm', 1.1, -0.35, 1.7, 0.4],
      ['littleCaps', -0.85, 0.55, 0.5, 0.1],
    ],
  },
  'bone-village': {
    things: [],
    plants: [
      ['crystal', -1, 0.4, 1.3, 0.3],
      ['glowFern', 0.9, -0.7, 0.7, 0.2],
      ['littleCaps', 0.25, 1, 0.45, 0.6],
    ],
    extra: () => {
      const home = hut();
      home.rotation.y = -Math.PI / 4;
      home.position.set(-0.88, 0, 2.45);
      home.scale.setScalar(0.72);
      return home;
    },
  },
  // Two fire pits at the foot of the roost.
  'nightwings-roost': {
    things: [
      ['fire-pit', -0.85, 0.55, 0.8],
      ['fire-pit', 0.85, 0.55, 0.8],
    ],
    plants: [
      ['basalt', 0, -0.95, 1.1, 0.4],
      ['crystal', -0.75, -0.65, 1.4, 0.2],
      ['crystal', 0.75, -0.65, 1.4, 0.7],
      ['littleCaps', 0.05, 0.7, 0.5, 0.6],
    ],
  },
  // One campfire among black rock and palms, and nothing that glows.
  'no-moon': {
    things: [['fire-pit', 0.1, 0.45, 0.9]],
    plants: [
      ['nightPalm', -1, -0.5, 2.3, 0.6],
      ['basalt', -0.15, -1, 1.3, 0.2],
      ['nightPalm', 0.95, -0.6, 2.5, 0.3],
      ['obsidian', 1.1, 0.5, 0.5, 0.8],
    ],
  },
  // Palms close together, and what grows at their roots.
  'roots-of-the-jungle': {
    things: [],
    plants: [
      ['nightPalm', -0.75, -0.7, 2.6, 0.3],
      ['nightPalm', 0, -1.1, 2.9, 0.8],
      ['nightPalm', 0.75, -0.7, 2.5, 0.1],
      ['glowFern', -0.95, 0.35, 0.7, 0.5],
      ['glowFern', 0.95, 0.4, 0.65, 0.2],
      ['littleCaps', 0.1, 0.85, 0.5, 0.7],
    ],
  },
  // Hardly any light: dark palms, and one small mushroom between them.
  'the-quiet-road': {
    things: [],
    plants: [
      ['nightPalm', -0.95, -0.4, 2.2, 0.2],
      ['nightPalm', -0.1, -1.05, 2.5, 0.7],
      ['nightPalm', 0.95, -0.45, 2, 0.4],
      ['obsidian', -0.85, 0.6, 0.5, 0.5],
      ['glowcap', 0.65, 0.65, 0.7, 0.3],
    ],
  },
  // Crystals, one higher than the other.
  'crystal-steps': {
    things: [],
    plants: [
      ['crystal', -1, 0.1, 0.8, 0.1],
      ['crystal', -0.35, -0.8, 1.2, 0.5],
      ['crystal', 0.55, -0.95, 1.7, 0.8],
      ['obsidian', 0.95, 0.35, 0.5, 0.3],
      ['littleCaps', -0.4, 0.8, 0.45, 0.6],
    ],
  },
  // Ferns that glow on both sides of a gap.
  'firefly-bridge': {
    things: [],
    plants: [
      ['glowFern', -0.85, -0.45, 0.75, 0.2],
      ['glowFern', -0.6, 0.6, 0.6, 0.6],
      ['glowFern', 0.9, -0.3, 0.75, 0.8],
      ['glowFern', 0.7, 0.7, 0.6, 0.3],
      ['nightPalm', 0.15, -1.1, 2.1, 0.5],
    ],
  },
  // Tall mushrooms around a clearing.
  'mushroom-hall': {
    things: [],
    plants: [
      ['glowcap', -0.7, -0.8, 2.6, 0.1],
      ['glowcap', 0.65, -0.9, 2.2, 0.5],
      ['glowcap', 1.1, 0.15, 1.5, 0.8],
      ['littleCaps', -1, 0.35, 0.6, 0.4],
      ['littleCaps', 0.35, 0.85, 0.5, 0.7],
    ],
  },
  // The two crystals that light its bends.
  'glow-moss': {
    things: [],
    plants: [
      ['crystal', -0.55, -0.85, 1.5, 0.2],
      ['crystal', 0.75, -0.75, 1.2, 0.7],
      ['glowFern', 1.05, 0.3, 0.55, 0.4],
      ['glowFern', -1.05, 0.2, 0.6, 0.8],
      ['littleCaps', 0.3, 0.85, 0.5, 0.3],
    ],
  },
};
