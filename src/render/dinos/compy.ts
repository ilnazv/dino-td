import { type DinoLook, twoLegged } from './look';

export const compyLook: DinoLook = {
  skin: 0xe2c044,
  dark: 0x8a6a1c,
  scale: 0.6,
  build: twoLegged,
  fall: { tip: 0.3, halfWidth: 0.14 },
  healthBar: { width: 0.5, above: 0.8 },
  raid: { favorite: 'baskets', carriesOff: true },
};
