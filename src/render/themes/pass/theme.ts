import { landTheme } from '../jungle/landTheme';
import { riverDinos } from '../jungle/theme';
import { passLand, thePass } from './land';

export const passTheme = landTheme(passLand, () => thePass, riverDinos);
