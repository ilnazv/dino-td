import { highlandDinos } from '../highlands/theme';
import { landTheme } from '../jungle/landTheme';
import type { DinoChoice } from '../look';
import { greySnow } from './greySnow';
import { passLand, passOf, snowLine } from './land';

/** Four of the highlands went on up into the snow, which has changed them. */
export const passDinos: DinoChoice = {
  ...highlandDinos,
  triceratops: 'Woolly',
  stegosaurus: 'Icicle',
  ankylosaurus: 'Icebreaker',
  pteranodon: 'Snowsail',
};

export const passTheme = landTheme(passLand, passOf, passDinos);
/** Golden grass and red cliffs at the start of the road, and snow at its end. */
export const snowLineTheme = landTheme(passLand, snowLine, passDinos);
/** Grey snow, and ash at the end of the road. */
export const greySnowTheme = landTheme(passLand, greySnow, passDinos);
