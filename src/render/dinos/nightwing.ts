import { type BufferGeometry, CylinderGeometry } from 'three';
import { coat } from './coat';
import { Sculpt, Tube, v } from './sculpt';
import { eye, MOUTH, shaded } from './theropod';

/** The colours of a night sky, with a beak and a crest that can be seen from far away. */
const skin = { back: 0x262b4c, side: 0x4a5590, belly: 0xd8e0ff };
const [PALE, CLAW] = [0x9fb0dc, 0xc03a90];
const [BEAK, BEAK_TIP] = [0xe8e0c8, 0xb03a5a];
const [CREST, CREST_TIP] = [0xc03a90, 0x63f0e0];
/** The skin of its wings from the front to the back edge, and the stars on it. */
export const WING_SKIN = [0x4a5590, 0x37307a, 0x2a8fa8] as const;
export const STARS = 0x9dfff0;

/** Where its parts hang, on a dino that faces +x and stands on y = 0. The last two are the same on both sides. */
export const NECK = v(0.2, 0.68, 0);
export const HEAD = v(0.4, 1.24, 0);
export const JAW = v(0.45, 1.225, 0);
export const HIP = v(-0.2, 0.52, 0.09);
export const SHOULDER = v(0.16, 0.66, 0.11);
const BEAK_LENGTH = 0.62;

/** A straight bone, one tile long, from the origin upwards. */
const bone = (from: number, until: number, color: number): BufferGeometry =>
  new Sculpt().add(new CylinderGeometry(until, from, 1, 6).translate(0, 0.5, 0), color).build();

/** All parts, each around the point that it hangs from. */
export function nightwingShapes() {
  const paint = shaded(skin);
  const fur = { colors: [skin.back, skin.side, PALE], tip: skin.belly };
  const body = new Sculpt();
  const trunk = new Tube([
    [-0.36, 0.5, 0.045, 0.045],
    [-0.22, 0.53, 0.115, 0.1],
    [0, 0.6, 0.155, 0.135],
    [0.17, 0.68, 0.12, 0.11],
    [0.26, 0.73, 0.075, 0.07],
  ]);
  trunk.skin(body, paint, { sides: 9 });
  coat(body, trunk, fur, { rows: 8, reach: 1.9, long: 0.12, wide: 0.08 });
  body.leaf(v(-0.32, 0.5, 0), v(-0.52, 0.47, 0), v(0, 0, 1), 0.09, skin.back, WING_SKIN[1], 0.3);

  const neck = new Sculpt();
  const throat = new Tube([
    [0.17, 0.65, 0.085, 0.078],
    [0.29, 0.82, 0.062, 0.056],
    [0.33, 1.02, 0.05, 0.046],
    [0.4, 1.23, 0.048, 0.045],
  ]);
  throat.skin(neck, paint, { steps: 7, sides: 8 });
  coat(neck, throat, fur, { rows: 9, reach: 2.5, long: 0.09, wide: 0.055 });

  const head = new Sculpt();
  const skull = new Tube([
    [0.34, 1.24, 0.045, 0.045],
    [0.43, 1.27, 0.078, 0.066],
    [0.55, 1.245, 0.048, 0.042],
  ]);
  skull.skin(head, paint, { steps: 5, sides: 8 });
  const beak = v(0.47, 1.262, 0);
  const point = v(0.47 + BEAK_LENGTH, 1.14, 0);
  head.leaf(beak, point, v(0, 1, 0), 0.09, BEAK, BEAK_TIP, 0.55, 0.2);
  [v(0.18, 1.52, 0), v(0.32, 1.58, 0), v(0.47, 1.54, 0)].forEach((tip, i) => {
    head.leaf(v(0.39 + i * 0.03, 1.31, 0), tip, v(1, 0.3, 0), 0.13, CREST, CREST_TIP, 0.14, 0.6);
  });
  eye(head, [0.455, 1.29, 0.052], 0.028, { iris: 0xd8ff6a, lid: skin.back, angry: 0.35 });

  const jaw = new Sculpt();
  const chin = v(0.45 + BEAK_LENGTH * 0.92, 1.125, 0);
  jaw.leaf(JAW.clone(), chin, v(0, 0, 1), 0.065, BEAK, BEAK_TIP, 0.45, 0.2);
  jaw.leaf(v(0.47, 1.232, 0), v(0.75, 1.185, 0), v(0, 0, 1), 0.03, MOUTH);

  // The toes of its feet point forward, and the claws of its hands forward and outwards.
  const foot = new Sculpt();
  for (const z of [-0.035, 0, 0.035]) {
    foot.leaf(v(-0.03, 0.03, z * 0.4), v(0.13, -0.025, z * 1.5), v(0, 0, 1), 0.04, skin.side, CLAW);
  }
  const hand = new Sculpt();
  for (const dx of [-0.03, 0.02, 0.07]) {
    hand.spike(v(dx * 0.5, 0.02, 0.01), v(0.06 + dx, -0.035, 0.08), 0.035, CLAW, skin.belly, 4);
  }
  return {
    body: body.build(),
    neck: neck.build([NECK.x, NECK.y, NECK.z]),
    head: head.build([HEAD.x, HEAD.y, HEAD.z]),
    jaw: jaw.build([JAW.x, JAW.y, JAW.z]),
    foot: foot.build(),
    hand: hand.build(),
    thigh: bone(0.075, 0.035, skin.side),
    shin: bone(0.034, 0.022, skin.back),
    upperArm: bone(0.06, 0.04, skin.side),
    forearm: bone(0.042, 0.03, skin.side),
    finger: bone(0.028, 0.016, skin.back),
  };
}
