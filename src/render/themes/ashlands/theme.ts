import { landTheme } from '../jungle/landTheme';
import { riverDinos } from '../jungle/theme';
import { ashLand, burntPinesLand, theAshlands, theBurntPines } from './land';

export const ashlandsTheme = landTheme(ashLand, () => theAshlands, riverDinos);
export const burntPinesTheme = landTheme(burntPinesLand, () => theBurntPines, riverDinos);
