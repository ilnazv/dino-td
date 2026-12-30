import { landTheme } from '../jungle/landTheme';
import type { DinoChoice } from '../look';
import { passDinos } from '../pass/theme';
import {
  ashLand,
  blackSnow,
  burntPinesLand,
  edgeLand,
  emberLand,
  glassLand,
  smokingLand,
  theAshlands,
  theBurntPines,
  theEdge,
  theEmberLand,
  theGlassLand,
  theSmokingField,
} from './land';

/** Three of the pass went on down into the ash, which has changed them. */
export const ashDinos: DinoChoice = {
  ...passDinos,
  triceratops: 'Bone tank',
  ankylosaurus: 'Slagback',
  pachyrhinosaurus: 'Ashguard',
};

export const ashlandsTheme = landTheme(ashLand, () => theAshlands, ashDinos);
export const smokingFieldTheme = landTheme(smokingLand, () => theSmokingField, ashDinos);
export const glassRoadTheme = landTheme(glassLand, () => theGlassLand, ashDinos);
export const emberNightTheme = landTheme(emberLand, () => theEmberLand, ashDinos);
export const cratersEdgeTheme = landTheme(edgeLand, () => theEdge, ashDinos);
export const burntPinesTheme = landTheme(burntPinesLand, () => theBurntPines, ashDinos);
/** Snow and cold cliffs at the start of the road, and ash at its end. */
export const blackSnowTheme = landTheme(ashLand, blackSnow, ashDinos);
