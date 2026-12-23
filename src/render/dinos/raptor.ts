import { type DinoLook, twoLegged } from './look';

export const raptorLook: DinoLook = {
  skin: 0xc8643c,
  dark: 0x7a3524,
  scale: 1,
  build: twoLegged,
  fall: { tip: 0.4, halfWidth: 0.14 },
  healthBar: { width: 0.75, above: 1.25 },
  raid: { favorite: 'wall', carriesOff: false },
};
