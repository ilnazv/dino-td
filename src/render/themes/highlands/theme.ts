import { landTheme } from '../jungle/landTheme';
import { riverDinos } from '../jungle/theme';
import { goldenEdge, highlandLand, theHighlands } from './land';

export const highlandsTheme = landTheme(highlandLand, () => theHighlands, riverDinos);
/** Meadow at the start of the road, and golden grass at its end. */
export const goldenEdgeTheme = landTheme(highlandLand, goldenEdge, riverDinos);
