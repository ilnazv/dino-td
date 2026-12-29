import { landTheme } from '../jungle/landTheme';
import { riverDinos } from '../jungle/theme';
import type { DinoChoice } from '../look';
import { goldenEdge, highlandLand, theHighlands } from './land';

/** Four of the river came along. The dry air and the red dust have changed them. */
export const highlandDinos: DinoChoice = {
  ...riverDinos,
  triceratops: 'Sunset',
  stegosaurus: 'Shieldbearer',
  baryonyx: 'Redfin',
  dilophosaurus: 'Dustcrest',
};

export const highlandsTheme = landTheme(highlandLand, () => theHighlands, highlandDinos);
/** Meadow at the start of the road, and golden grass at its end. */
export const goldenEdgeTheme = landTheme(highlandLand, goldenEdge, highlandDinos);
