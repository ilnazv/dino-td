import type { Triple } from '../../dinos/look';
import { colors, type Kit } from '../../towers/kit';

const { cos, sin } = Math;
const FACES = 3;

/** A pole of carved faces, with wings at the top. `turn` is where they look, in radians from +z. */
export function totem(kit: Kit, height: number, seed: number, turn: number): Kit {
  kit.rock([0, 0.03, 0], 0.24, colors.stone, { seed, flat: 0.6, moss: 0.7 });
  for (let i = 0; i < FACES; i++) {
    const [low, high] = [(height * i) / FACES, (height * (i + 1)) / FACES - 0.03];
    const middle = (low + high) / 2;
    const wood = i % 2 ? 0x9b6a3d : colors.wood;
    kit.log([0, low, 0], [0, high, 0], 0.15, wood, { sides: 8, cap: colors.cut });
    const paint = [colors.red, colors.teal, colors.yellow][(i + seed) % 3] ?? colors.red;
    kit.ring([0, high, 0], 0.15, 0.025, paint);
    face(kit, middle, turn);
  }
  for (const side of [-0.55, 0.55]) {
    const tip: Triple = [cos(turn) * side, height + 0.12, -sin(turn) * side];
    kit.leaf([0, height - 0.12, 0], tip, [0, 1, 0], 0.2, colors.teal, colors.cream);
  }
  return kit;
}

function face(kit: Kit, y: number, turn: number): void {
  const at = (out: number, aside: number, up: number): Triple => [
    sin(turn) * out + cos(turn) * aside,
    y + up,
    cos(turn) * out - sin(turn) * aside,
  ];
  for (const side of [-0.07, 0.07]) {
    kit.ball(at(0.163, side, 0.07), 0.042, 0xffffff);
    kit.ball(at(0.198, side, 0.07), 0.022, 0x15100f, [1, 1, 1], 0);
  }
  kit.box([0.15, 0.045, 0.05], at(0.163, 0, -0.06), colors.bone, [0, turn, 0]);
}
