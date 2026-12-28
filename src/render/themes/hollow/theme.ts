import { landTheme } from '../jungle/landTheme';
import { riverDinos } from '../jungle/theme';
import { hollowLand, theHollow } from './land';

export const hollowTheme = landTheme(hollowLand, () => theHollow, riverDinos);
