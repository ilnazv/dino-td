import { landTheme } from '../jungle/landTheme';
import { riverDinos } from '../jungle/theme';
import type { DinoChoice, Theme } from '../look';
import { frostLand, goldenEdge, highlandLand, snowEdge, theFrost, theHighlands } from './land';

/** On the rock ledges: the rim and the middle. */
const SNOW = [0xdce8f5, 0xf6faff] as const;

/** Four of the river came along. The dry air and the red dust have changed them. */
export const highlandDinos: DinoChoice = {
  ...riverDinos,
  ankylosaurus: 'Redrock',
  pteranodon: 'Sky porter',
  triceratops: 'Sunset',
  stegosaurus: 'Shieldbearer',
  baryonyx: 'Redfin',
  dilophosaurus: 'Dustcrest',
};

export const highlandsTheme = landTheme(highlandLand, () => theHighlands, highlandDinos);
/** Meadow at the start of the road, and golden grass at its end. */
export const goldenEdgeTheme = landTheme(highlandLand, goldenEdge, highlandDinos);
/** Golden grass at the start of the road, and the first snow at its end. */
export const snowEdgeTheme: Theme = {
  ...landTheme(frostLand, snowEdge, highlandDinos),
  ledgeTops: SNOW,
};
/** The first snow everywhere. */
export const frostTheme: Theme = {
  ...landTheme(frostLand, () => theFrost, highlandDinos),
  ledgeTops: SNOW,
};
