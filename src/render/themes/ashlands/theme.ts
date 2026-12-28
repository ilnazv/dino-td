import { landTheme } from '../jungle/landTheme';
import { riverDinos } from '../jungle/theme';
import { ashLand, theAshlands } from './land';

export const ashlandsTheme = landTheme(ashLand, () => theAshlands, riverDinos);
