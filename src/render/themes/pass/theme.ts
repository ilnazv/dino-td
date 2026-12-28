import { landTheme } from '../jungle/landTheme';
import { riverDinos } from '../jungle/theme';
import { passLand, passOf } from './land';

export const passTheme = landTheme(passLand, passOf, riverDinos);
