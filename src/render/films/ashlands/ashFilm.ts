import { mix, smooth } from '../../noise';
import { Person } from '../../person';
import { Cast, place } from '../cast';
import { Film } from '../film';
import type { FilmSet, RoadPoint } from '../filmSet';
import { RIDE, Ride } from '../ride';
import { between, part, type Shot } from '../shot';
import { BLINK, FALL, GROUND, REARS, Thrown } from '../thrown';
import { VioletEyes } from '../violetEyes';
import { Mask } from './mask';

const GOLD = 0xffdf8b;
const DARK = 0x170e24;
export const STOP = 4;
export const CRACK = 7.6;
/** Seconds into the memory when the crack starts to close. */
export const CLOSE = 3.7;

/** The people and dinos from the jungle. This time the rider is in sight as well. */
class Morning {
  readonly cast: Cast;
  readonly rider = new Person(1.1);
  readonly eyes: VioletEyes;
  readonly mask: Mask;
  readonly remember: (past: boolean) => void;

  constructor(set: FilmSet) {
    this.cast = new Cast(set.road);
    this.eyes = new VioletEyes(this.cast.friend.model);
    set.road.add(this.rider.model);
    this.mask = new Mask(set.camera);
    this.remember = set.flashback();
  }

  hide(): void {
    this.cast.hide();
    this.rider.model.visible = this.mask.model.visible = false;
    this.eyes.shine(0);
    this.remember(false);
  }
}

/** From beside the road, the very same ride, blink and fall as in the first intro. */
class Call implements Shot {
  readonly seconds = 8.5;
  private readonly ride: Ride;
  private readonly thrown: Thrown;

  constructor(
    private readonly set: FilmSet,
    private readonly morning: Morning,
  ) {
    this.ride = new Ride(set, morning.cast);
    this.thrown = new Thrown(set, morning.cast);
  }

  show(seconds: number): void {
    const { set, morning } = this;
    morning.remember(true);
    const since = seconds - STOP;
    if (since < 0) this.ride.pose(RIDE.seconds + since);
    else this.thrown.pose(since);
    this.carry(since);

    const blink = Math.max(0, 1 - Math.abs(since - BLINK.at) / BLINK.half);
    morning.eyes.shine(blink);
    const call = smooth(-1, BLINK.at, since) * (1 - smooth(BLINK.at, REARS.to, since));
    const crack = smooth(CRACK, this.seconds, seconds);
    const approach = smooth(0, STOP + 1, seconds);
    const eye: RoadPoint = [
      mix(0, 1.4, approach),
      1.65 + 0.04 * Math.sin(seconds * 2),
      mix(4.8, 3.4, approach),
    ];
    const lift = Math.sin(Math.PI * part(since, REARS.from, REARS.to));
    const to: RoadPoint = [
      mix(-0.5, 1.66, approach),
      0.7 + 0.31 * lift - 0.2 * smooth(FALL.from, FALL.to, since),
      0,
    ];
    set.look(eye, to, 48, 0.024 * Math.sin(seconds * 1.5) + 0.05 * blink);
    set.gloom(0.45 + 0.32 * call);
    morning.mask.show(call, crack);
    set.veil(GOLD, smooth(0.65, 1, crack));
  }

  /** Up off the neck when the friend rears, over and down to where the rider lands. */
  private carry(since: number): void {
    const { rider, cast } = this.morning;
    const fall = part(since, FALL.from, FALL.to);
    const along = cast.friend.model.position.x;
    const seat: RoadPoint = [along - 0.22, 0.805 + 0.025 * Math.sin(Math.min(since, 0) * 4), 0];
    const [x, y, z] = between(seat, GROUND, fall);
    place(rider, [x, y + 2.5 * fall * (1 - fall) - 0.2 * fall, z], -0.9 * fall);
    rider.model.rotation.z = -0.12 - 1.15 * fall;
    const arms = smooth(REARS.from, FALL.to, since);
    rider.wave(-0.2 + 1.65 * arms, -0.2 + 1.65 * arms);
  }
}

/** A gentler morning seen through the crack, until it closes. */
class Memory implements Shot {
  readonly seconds = 5;

  constructor(
    private readonly set: FilmSet,
    private readonly morning: Morning,
  ) {}

  show(seconds: number): void {
    const { set, morning } = this;
    morning.remember(true);
    const { friend, child } = morning.cast;
    const step = smooth(0.25, 2.1, seconds);
    const nuzzle = smooth(1.1, 2.6, seconds) * (1 - smooth(3.2, 4.7, seconds));
    place(friend, [-1.4, 0, -0.3], 0.52);
    friend.pose({ neck: -0.18 - 0.38 * nuzzle, head: -0.1, neckYaw: -0.14 * nuzzle });
    friend.stand();
    place(child, [1 - 0.52 * step, 0.04 * Math.abs(Math.sin(step * 9)), 0.59], -2.65);
    child.wave(-0.8 + step, -0.8 + 1.3 * step + 0.14 * Math.sin(seconds * 4));

    const closer = smooth(0, this.seconds, seconds);
    set.look(
      [0.15, 0.88 - 0.18 * closer, 3.05 - 0.48 * closer],
      [-0.08, 0.57, 0.08],
      44,
      -0.025,
      1.65,
    );
    set.drift(seconds);
    const closing = smooth(CLOSE, this.seconds, seconds);
    morning.mask.show(0, 1 - closing);
    if (closing > 0) set.veil(DARK, closing);
    else set.veil(GOLD, 1 - 0.86 * smooth(0, 0.8, seconds) - 0.14 * smooth(3.2, CLOSE, seconds));
  }
}

/** Back to the ash, rising into the view of Black Snow. */
class Ash implements Shot {
  readonly seconds = 4.5;
  constructor(private readonly set: FilmSet) {}

  show(seconds: number): void {
    this.set.fly([-3.5, 1, 0.2], [3, 0.7, 0], 50, smooth(0.1, 4, seconds));
    this.set.veil(DARK, 1 - smooth(0, 1.2, seconds));
  }
}

export function createAshFilm(set: FilmSet): Film {
  const cast = new Morning(set);
  return new Film(set, {
    cast,
    shots: [new Call(set, cast), new Memory(set, cast), new Ash(set)],
    lines: [
      { from: 1.3, to: 5.2, text: 'That morning, it was calling them.' },
      { from: 9.5, to: 12.8, text: 'Whose eyes are these?' },
      { from: 14.8, to: 18, text: 'The Ashlands', title: true },
    ],
  });
}
