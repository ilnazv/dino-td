import { type LoopName, renderLoop } from './loops';
import type { Stereo } from './studio/studio';
import { TURN } from './waves';

// Measured in the comparison player to match the original loudness across both ears.
const gains: Record<LoopName, number> = {
  tar: 1.0302494781836269,
  lava: 1.0314549621288505,
  volcano: 0.9843761412313731,
  brew: 1.0200118675951313,
  dance: 1.0529409762270336,
};

// Keep the heavier sounds in the middle. Move the smaller ones gently
// between the ears. Opposite offsets cancel when played through one speaker.
export function refinedLoop(name: LoopName): Stereo {
  function channel(side: number) {
    const pan = (t: number, speed: number) => side * Math.sin(TURN * t * speed);
    switch (name) {
      case 'tar':
        return renderLoop(
          name,
          (t, bubbles, drops, spray) =>
            bubbles * (1 + 0.12 * pan(t, 0.74)) +
            drops * (0.88 - 0.28 * pan(t, 1.31)) +
            0.63 * spray,
        );
      case 'lava':
        return renderLoop(
          name,
          (t, bubbles, crackle, boil, hiss = 0) =>
            bubbles * (1 + 0.09 * pan(t, 0.61)) +
            crackle * (0.74 - 0.19 * pan(t, 1.27)) +
            1.1 * boil +
            0.55 * hiss,
        );
      case 'volcano':
        return renderLoop(
          name,
          (t, rumble, blast, rocks) =>
            1.14 * rumble +
            blast * (0.94 + 0.14 * pan(t, 0.47)) +
            rocks * (0.8 - 0.22 * pan(t, 0.87)),
        );
      case 'brew':
        return renderLoop(
          name,
          (t, bubbles, sparkle, fizz) =>
            bubbles * (1 + 0.16 * pan(t, 0.93)) +
            sparkle * (0.78 - 0.24 * pan(t, 0.62)) +
            0.68 * fizz,
        );
      case 'dance':
        return renderLoop(
          name,
          (t, shake, staff, hum, breath = 0) =>
            shake * (0.62 + 0.23 * side * Math.cos(8 * (t - 0.14))) +
            staff * (0.91 - 0.12 * side) +
            hum +
            0.72 * breath,
        );
    }
  }
  const left = channel(-1),
    right = channel(1);
  for (const side of [left, right])
    for (let i = 0; i < side.length; i++) side[i] = (side[i] ?? 0) * gains[name];
  return { left, right };
}
