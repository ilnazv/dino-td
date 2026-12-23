import { type DinoLook, twoLegged } from './look';
import { scurry } from './walks';

export const compyLook: DinoLook = {
  scale: 0.6,
  build: () => twoLegged(0xe2c044, 0x8a6a1c),
  walk: scurry,
  fall: { tip: 0.3, halfWidth: 0.14 },
  healthBar: { width: 0.5, above: 0.8 },
  raid: { favorite: 'baskets', carriesOff: true },
};
