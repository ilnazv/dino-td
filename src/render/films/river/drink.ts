import { mix, smooth } from '../../noise';
import { place } from '../cast';
import type { FilmSet, RoadPoint } from '../filmSet';
import type { Shot } from '../shot';
import type { Travellers } from './travellers';

/** Where the child stands, what it looks at, and how much it sees from top to bottom, in degrees. */
export const CHILD = {
  eye: [-1.5, 0.62, -1.35] as RoadPoint,
  to: [-2.3, 0.42, -4.3] as RoadPoint,
  angle: 56,
};
/** Where they drink on the other bank, and how they are turned from the road's direction. */
const places = [
  { at: [-5, 0, -4.8], turn: 1.1 },
  { at: [-3.95, 0, -4.6], turn: 1.4 },
  { at: [-2.55, 0, -4.75], turn: 1.7 },
  { at: [-1.5, 0, -4.7], turn: 1.95 },
] as const;
/** When all of them lift their heads, in the same moment, and when they turn up the stream. */
export const LOOK_UP = { from: 1.9, to: 2.1 } as const;
export const TURN = { from: 2.35, to: 2.95, up: 0.35 } as const;

/** The second shot: through the eyes of the child, dinos drink. Then all at once they look up the stream. */
export class Drink implements Shot {
  readonly seconds = 4.8;

  constructor(
    private readonly set: FilmSet,
    private readonly cast: Travellers,
  ) {}

  show(seconds: number): void {
    placeDrinkers(this.cast, seconds);
    this.set.look(CHILD.eye, CHILD.to, CHILD.angle, Math.sin(seconds * 0.9) * 0.006);
    // Even the dust stops with them.
    this.set.drift(Math.min(seconds, LOOK_UP.from));
  }
}

/** Puts the dinos on the other bank, and the pole with the mask next to the child. */
export function placeDrinkers({ drinkers, pole, mask }: Travellers, seconds: number): void {
  const up = smooth(LOOK_UP.from, LOOK_UP.to, seconds);
  const turned = smooth(TURN.from, TURN.to, seconds);
  drinkers.forEach((dino, i) => {
    const { at, turn } = places[i] ?? places[0];
    place(dino, [at[0], at[1], at[2]], mix(turn, TURN.up, turned));
    const sip = Math.sin(seconds * 3 + i * 1.7) * 0.018;
    dino.model.rotation.z = (sip - 0.24) * (1 - up);
    dino.walk(i * 0.1 + turned * 0.3);
  });
  // Its beam reaches over the water into the picture, and the mask looks at the child as it swings.
  place({ model: pole }, [-0.85, 0, -2.7], Math.PI);
  mask.rotation.y = 1.4 + Math.sin(seconds * 1.4) * 0.3;
}
