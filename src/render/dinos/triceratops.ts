import { type Build, boxes, boxJoint, type DinoLook, type Leg } from './look';
import { heavyPlod } from './walks';

const skin = 0x6f8fa8;
const dark = 0x3d5468;

function build(): Build {
  // Its hind knees bend forwards and its front ones backwards.
  const leg = (x: number, z: number): Leg => ({
    hip: [x, 0.42, z],
    thigh: 0.2,
    shin: 0.19,
    knee: x < 0 ? 1 : -1,
    ankle: [-0.07, 0.09],
    stand: 0.07,
    shapes: {
      thigh: boxes([[dark, [0.17, 0.24, 0.14], [0, -0.09, 0]]]),
      shin: boxes([[dark, [0.13, 0.22, 0.12], [0, -0.09, 0]]]),
      foot: boxes([[dark, [0.15, 0.1, 0.14], [-0.005, -0.04, 0]]]),
    },
  });
  return {
    body: boxes([[skin, [0.8, 0.42, 0.48], [-0.05, 0.47, 0]]]),
    middle: 0.5,
    neck: boxJoint([0.32, 0.52, 0], [skin, [0.2, 0.26, 0.28], [0.38, 0.53, 0]]),
    head: boxJoint(
      [0.42, 0.54, 0],
      [dark, [0.1, 0.56, 0.62], [0.42, 0.64, 0]],
      [skin, [0.36, 0.22, 0.3], [0.6, 0.54, 0]],
      [dark, [0.3, 0.06, 0.06], [0.76, 0.71, 0.1]],
      [dark, [0.3, 0.06, 0.06], [0.76, 0.71, -0.1]],
    ),
    jaw: boxJoint([0.47, 0.42, 0], [dark, [0.28, 0.07, 0.24], [0.6, 0.4, 0]]),
    tail: [
      boxJoint([-0.42, 0.5, 0], [skin, [0.2, 0.16, 0.16], [-0.5, 0.47, 0]]),
      boxJoint([-0.57, 0.47, 0], [skin, [0.2, 0.11, 0.11], [-0.65, 0.45, 0]]),
    ],
    legs: [leg(-0.3, 0.14), leg(0.22, 0.14), leg(-0.3, -0.14), leg(0.22, -0.14)],
  };
}

export const triceratopsLook: DinoLook = {
  scale: 1.1,
  build,
  walk: heavyPlod,
  fall: { tip: 0.6, halfWidth: 0.28 },
  healthBar: { width: 1.1, above: 1.35 },
  raid: { favorite: 'huts', carriesOff: false },
};
