import { sturdyLeg, sturdyThigh } from './horned';
import type { Build, Joint, Leg, Triple } from './look';
import { type Ring, Sculpt, Tube } from './sculpt';
import { both, type Eyes, eye, MOUTH, type Skin, shaded } from './theropod';

/** A pair of legs: the left hip, and how long and thick they are, where 1 is normal. */
interface LegPair {
  readonly hip: Triple;
  readonly long: number;
  readonly thick: number;
}

/** The proportions of a dino on four legs. The rings run from the back of each part to its front, or to the tip of the tail. */
export interface FourLeggedShape {
  readonly body: readonly Ring[];
  /** Below 1 the body is squarer. */
  readonly boxy?: number;
  readonly neck: readonly Ring[];
  readonly tail: readonly Ring[];
  readonly skull: readonly Ring[];
  readonly jaw: readonly Ring[];
  readonly jawAt: readonly [number, number];
  readonly eye: { readonly at: Triple; readonly radius: number };
  readonly headScale: number;
  readonly rear: LegPair;
  readonly front: LegPair;
  /** The height the body turns around. */
  readonly middle: number;
  /** The colour of its nose, if it is another one. */
  readonly nose?: number;
}

/** What there is to add details to. */
export interface FourLeggedParts {
  readonly body: Sculpt;
  readonly neck: Sculpt;
  readonly head: Sculpt;
  readonly thighs: readonly Sculpt[];
  /** The part of the tail that has this place on it. */
  readonly tailAt: (t: number) => Sculpt;
  readonly tubes: Readonly<Record<'body' | 'neck' | 'tail' | 'skull' | 'leg', Tube>>;
}

/** Where each of the three parts of the tail begins and ends. They overlap a little. */
const TAIL_PARTS = [
  [0, 0.35],
  [0.31, 0.68],
  [0.64, 1],
] as const;

/** Builds a dino on four sturdy legs from its proportions and colours. `dress` adds the details of one look. */
export function fourLegged(
  shape: FourLeggedShape,
  skin: Skin,
  eyes: Eyes,
  dress: (parts: FourLeggedParts) => void,
  plates: readonly Joint[] = [],
): Build {
  const [body, neck, head, jaw] = [new Sculpt(), new Sculpt(), new Sculpt(), new Sculpt()];
  const tails = [new Sculpt(), new Sculpt(), new Sculpt()] as const;
  const tailAt = (t: number) => (t < 0.33 ? tails[0] : t < 0.66 ? tails[1] : tails[2]);
  const tubes = {
    body: new Tube(shape.body, { boxy: shape.boxy ?? 1 }),
    neck: new Tube(shape.neck),
    tail: new Tube(shape.tail, { backwards: true }),
    skull: new Tube(shape.skull, { boxy: 0.85 }),
    leg: sturdyThigh,
  };
  const paint = shaded(skin);
  tubes.body.skin(body, paint, { steps: 11, sides: 12 });
  tubes.neck.skin(neck, paint, { steps: 6, sides: 9 });
  tubes.skull.skin(
    head,
    (t, a) => (shape.nose && t > 0.8 ? shape.nose : a < 1 ? skin.back : skin.side),
    { steps: 7 },
  );
  new Tube(shape.jaw, { boxy: 0.85 }).skin(jaw, (_, a) => (a < 0.9 ? MOUTH : skin.belly), {
    steps: 4,
    sides: 8,
  });
  tails.forEach((to, i) => {
    const [from, until] = TAIL_PARTS[i] ?? [0, 1];
    tubes.tail.skin(to, paint, { steps: 4, sides: 8, from, until });
  });
  eye(head, shape.eye.at, shape.eye.radius, eyes);
  for (const side of both) tubes.skull.spot(head, 0.9, side * 0.9, 0.012, 0x2a1d22);

  const legs = both.flatMap((side) =>
    [shape.rear, shape.front].map(({ hip: [x, y, z], long, thick }) => {
      const { thigh, finish } = sturdyLeg(skin, [x, y, side * z], long);
      return { thigh, finish: () => thicker(finish(), thick) };
    }),
  );
  dress({ body, neck, head, thighs: legs.map(({ thigh }) => thigh), tailAt, tubes });

  const joint = (x: number, y: number, sculpt: Sculpt): Joint => ({
    pivot: [x, y, 0],
    shape: sculpt.build([x, y, 0]),
  });
  const on = (tube: Tube, t: number, sculpt: Sculpt): Joint => {
    const { x, y } = tube.centre(t);
    return joint(x, y, sculpt);
  };
  return {
    body: body.build(),
    middle: shape.middle,
    neck: on(tubes.neck, 0.08, neck),
    head: on(tubes.neck, 0.95, head),
    headScale: shape.headScale,
    jaw: joint(...shape.jawAt, jaw),
    tail: [
      on(tubes.tail, 0.03, tails[0]),
      on(tubes.tail, 0.33, tails[1]),
      on(tubes.tail, 0.66, tails[2]),
    ],
    legs: legs.map(({ finish }) => finish()),
    plates,
  };
}

/** The same leg with a thicker thigh and shin, and a foot that is larger all over. */
function thicker(leg: Leg, by: number): Leg {
  const { ankle, stand, shapes } = leg;
  return {
    ...leg,
    ankle: [ankle[0] * by, ankle[1] * by],
    stand: stand * by,
    shapes: {
      thigh: shapes.thigh.scale(by, 1, by),
      shin: shapes.shin.scale(by, 1, by),
      foot: shapes.foot.scale(by, by, by),
    },
  };
}
