import { type DinoLook, twoLegged } from './look';
import { huntingSprint } from './walks';

export const raptorLook: DinoLook = {
  scale: 1,
  build: () => twoLegged(0xc8643c, 0x7a3524),
  walk: huntingSprint,
  fall: { tip: 0.4, halfWidth: 0.14 },
  healthBar: { width: 0.75, above: 1.25 },
  raid: { favorite: 'wall', carriesOff: false },
};
