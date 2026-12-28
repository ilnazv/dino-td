import type { DinoChoice } from '../look';
import { forestEdge, jungleLand, meadowLand, theJungle, theMeadow } from './land';
import { landTheme } from './landTheme';

const jungleDinos: DinoChoice = {
  compy: 'Sunny',
  raptor: 'Tiger',
  triceratops: 'Classic',
  pachycephalosaurus: 'Brawler',
  parasaurolophus: 'Bugle',
  stegosaurus: 'Ember',
  broodMother: 'Bonebeak',
};
/** The hardest four of the jungle went on to the river, which has changed them. */
export const riverDinos: DinoChoice = {
  ...jungleDinos,
  triceratops: 'Mossback',
  pachycephalosaurus: 'Bullseye',
  parasaurolophus: 'Sailback',
  stegosaurus: 'Lilyplate',
  baryonyx: 'Tidefin',
  halszkaraptor: 'Paddlefoot',
  dilophosaurus: 'Mudcrest',
  oldSailjaw: 'Sailjaw',
};

export const jungleTheme = landTheme(jungleLand, () => theJungle, jungleDinos);
/** The open land along the Great River. */
export const riverTheme = landTheme(meadowLand, () => theMeadow, riverDinos);
/** Where the jungle ends: forest at the start of the road, and meadow at its end. */
export const forestEdgeTheme = landTheme(meadowLand, forestEdge, riverDinos);
