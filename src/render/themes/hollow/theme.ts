import { landTheme } from '../jungle/landTheme';
import { riverDinos } from '../jungle/theme';
import { craterRim, hollowLand, theHollow } from './land';

export const hollowTheme = landTheme(hollowLand, () => theHollow, riverDinos);
/** Ashes at the start of the road, and the glowing forest at its end. */
export const craterRimTheme = landTheme(hollowLand, craterRim, riverDinos);
