import { ashDinos } from '../ashlands/theme';
import { landTheme } from '../jungle/landTheme';
import type { DinoChoice } from '../look';
import { craterRim, hollowLand, theHollow } from './land';

/** Four dinos of the ash went on down into the crater, where they began to glow. */
export const hollowDinos: DinoChoice = {
  ...ashDinos,
  ankylosaurus: 'Glowcap',
  dimetrodon: 'Moonfan',
  kentrosaurus: 'Sporeback',
  pachyrhinosaurus: 'Moonshield',
};

export const hollowTheme = landTheme(hollowLand, () => theHollow, hollowDinos);
/** Ashes at the start of the road, and the glowing forest at its end. */
export const craterRimTheme = landTheme(hollowLand, craterRim, hollowDinos);
