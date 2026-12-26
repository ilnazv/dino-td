import { Group, type Mesh } from 'three';
import type { PathPoint } from '../../../sim/path';
import { PEOPLE_SIZE, VILLAGE_SIZE } from '../../sizes';
import { createAimingArm, createBody, createHead } from '../../towers/hunter';
import { once } from '../../towers/kit';
import { besideRoad } from './jungleLayout';
import { allHuts, type Breakable, basket, storehouse } from './villageParts';

/** Tiles along the road from the end of the path, and aside from it. */
type Spot = readonly [along: number, aside: number];
type Activity = 'cook' | 'sit' | 'talk' | 'carry' | 'play' | 'guard';

interface Life {
  readonly does: Activity;
  /** Where it looks meanwhile. One that carries or plays goes there and back. */
  readonly towards: Spot;
  readonly size: number;
  /** From home to the hiding place, and on from there into the jungle. */
  readonly way: readonly Spot[];
  /** Where on the way it hides, and what breaks before it has to run on. None hides in the jungle only. */
  readonly hiding?: { readonly at: number; readonly place: Breakable; readonly inside: Spot };
}

const [hutA, hutB, hutC, hutD] = allHuts as [Breakable, Breakable, Breakable, Breakable];
const lives: readonly Life[] = [
  {
    does: 'cook',
    towards: [5.1, 0.95],
    size: 1.1,
    way: [
      [5.1, 0.32],
      [4.12, 0.4],
      [4.12, 1.5],
      [4.95, 1.85],
      [4.12, 1.5],
      [4.12, 0.3],
      [8.4, 0.1],
      [9, 1],
      [9, 6.5],
    ],
    hiding: { at: 3, place: hutC, inside: [4.5, 2.45] },
  },
  {
    does: 'sit',
    towards: [5.1, 0.95],
    size: 1.05,
    way: [
      [5.8, 0.98],
      [6.15, 0.42],
      [8.05, 0.4],
      [8.2, 1.7],
      [7.98, 2.22],
      [9, 2.6],
      [9, 6.5],
    ],
    hiding: { at: 4, place: hutD, inside: [7.3, 2.6] },
  },
  {
    does: 'talk',
    towards: [6.4, -0.95],
    size: 1.12,
    way: [
      [5.85, -0.85],
      [5.5, -1.1],
      [5.17, -1.55],
      [5.15, -2.02],
      [5.17, -1.55],
      [5.6, -1],
      [6, -0.3],
      [8.9, -0.3],
      [9.7, -0.9],
      [9.8, -6.5],
    ],
    hiding: { at: 3, place: hutA, inside: [4.5, -2.4] },
  },
  {
    does: 'talk',
    towards: [5.85, -0.85],
    size: 1.05,
    way: [
      [6.4, -0.95],
      [6.9, -0.55],
      [7.8, -0.55],
      [7.95, -1.2],
      [7.8, -1.5],
      [7.95, -1.2],
      [8, -0.5],
      [9.6, -0.6],
      [9.8, -6.5],
    ],
    hiding: { at: 4, place: hutB, inside: [7.2, -2.1] },
  },
  {
    does: 'play',
    towards: [6.9, 0.25],
    size: 0.75,
    way: [
      [7.4, -0.3],
      [9.4, -0.7],
      [9.6, -2.2],
      [9.4, -2.85],
      [9.7, -6.5],
    ],
    hiding: { at: 3, place: storehouse, inside: [8.8, -3] },
  },
  {
    does: 'carry',
    towards: [6.8, -0.1],
    size: 1.08,
    way: [
      [4.3, -0.05],
      [9.2, 0.1],
      [9.7, -0.9],
      [9.8, -6.5],
    ],
  },
  {
    does: 'guard',
    towards: [0, 0],
    size: 1.15,
    way: [
      [3.2, -0.55],
      [4.6, -0.2],
      [8.4, 0.2],
      [9.1, 1],
      [9.1, 6.5],
    ],
  },
];

/** Tiles per second. */
const RUN = 3.4;
const WALK = 0.9;
/** Seconds of the jump when they notice a dino, and how much later than others some notice it. */
const JUMP = 0.4;
const SLOW_WITTED = 0.35;
/** Seconds without dinos until they dare to come back. */
const WAIT = 1.5;
/** Seconds from one peek out of the hiding place to the next. */
const PEEK = 2.6;
const NECK = 0.47;

const createLoad = once(() => basket(0, 0, 0xe8a33a));

/** The people of the village, who hide from the dinos. */
export class Villagers {
  readonly model = new Group();
  private readonly people: readonly Villager[];
  private calm = 0;

  constructor(exit: PathPoint) {
    this.people = lives.map((life, i) => new Villager(life, i, exit));
    this.model.add(...this.people.map(({ model }) => model));
    for (const { load } of this.people) if (load) this.model.add(load);
  }

  /** `danger` is whether dinos are about. Once all is `ruined`, there is nothing to come back to. */
  update(
    seconds: number,
    danger: boolean,
    ruined: boolean,
    isBroken: (place: Breakable) => boolean,
  ): void {
    this.calm = danger ? 0 : this.calm + seconds;
    const away = danger || ruined || this.calm < WAIT;
    for (const person of this.people) person.update(seconds, danger, away, isBroken);
  }

  reset(): void {
    this.calm = 0;
    for (const person of this.people) person.reset();
  }
}

class Villager {
  readonly model = new Group();
  /** What it carries. It drops it when it runs, and picks it up again. */
  readonly load: Mesh | null;
  private readonly head = createHead();
  private readonly arms = [createAimingArm(), createAimingArm()] as const;
  private readonly life: Life;
  private readonly exit: PathPoint;
  /** Makes it move at other moments than the others. */
  private readonly offset: number;
  private spot: Spot;
  /** The last point of its way that it reached. */
  private reached = 0;
  /** Radians from the road's direction. */
  private facing = 0;
  private time = 0;
  /** Seconds since it noticed a dino, or null while it feels safe. */
  private scared: number | null = null;
  /** On its way to the other end of its walk, and not back. */
  private outward = true;

  constructor(life: Life, index: number, exit: PathPoint) {
    this.life = life;
    this.exit = exit;
    this.offset = index * 1.7;
    this.spot = life.way[0] ?? [0, 0];
    this.load = life.does === 'carry' ? createLoad() : null;
    this.model.name = 'villager';
    this.head.position.set(0.01, NECK, 0);
    for (const [i, arm] of this.arms.entries()) arm.position.set(0, 0.4, i === 0 ? -0.14 : 0.14);
    this.model.add(createBody(), this.head, ...this.arms);
    this.model.scale.setScalar(life.size * PEOPLE_SIZE);
    this.load?.scale.setScalar(VILLAGE_SIZE);
    this.reset();
  }

  reset(): void {
    this.spot = this.life.way[0] ?? this.spot;
    this.reached = 0;
    this.time = this.offset;
    this.scared = null;
    this.outward = true;
    this.stand();
    this.beBusy(0);
    this.place();
  }

  private stand(): void {
    this.model.visible = true;
    this.model.position.y = 0;
    this.model.rotation.z = 0;
    this.head.rotation.y = 0;
  }

  update(
    seconds: number,
    danger: boolean,
    away: boolean,
    isBroken: (place: Breakable) => boolean,
  ): void {
    const { way, hiding } = this.life;
    this.time += seconds;
    this.stand();
    if (danger && this.scared === null) this.scared = -(this.offset % 1) * SLOW_WITTED;
    if (!away) this.scared = null;

    if (this.scared !== null && this.scared < JUMP) {
      this.scared += seconds;
      if (this.scared < 0) this.beBusy(0);
      else this.jump(this.scared / JUMP);
    } else if (away && this.reached === 0 && this.scared === null) {
      this.beBusy(seconds);
    } else if (away) {
      const end = hiding && !isBroken(hiding.place) ? hiding.at : way.length - 1;
      if (this.reached === end || this.go(end, RUN * seconds)) this.hide(end, seconds);
      else this.panic();
    } else if (this.reached > 0) {
      // Carefully: a few steps, then a look around.
      const stops = Math.sin(this.time * 2.2) < -0.4;
      this.go(0, stops ? 0 : WALK * seconds);
      this.wave(-0.9, -0.9);
      this.head.rotation.y = Math.sin(this.time * 2.2) * 0.7;
      this.hop(stops ? 0 : 0.03);
    } else {
      this.beBusy(seconds);
    }
    this.place();
  }

  /** Moves along its way to one of its points, and returns whether it is there. */
  private go(end: number, tiles: number): boolean {
    let left = tiles;
    for (;;) {
      const next = this.reached + Math.sign(end - this.reached);
      const to = this.life.way[next];
      if (!to) return true;
      left = this.walkTo(to, left);
      if (left < 0) return false;
      this.reached = next;
      if (next === end) return true;
    }
  }

  /** Returns the tiles that are left once it is there, or -1 if it does not get there. */
  private walkTo(to: Spot, tiles: number): number {
    const [dx, dz] = [to[0] - this.spot[0], to[1] - this.spot[1]];
    const distance = Math.hypot(dx, dz);
    if (distance > 0.01) this.facing = Math.atan2(dz, dx);
    if (distance <= tiles) {
      this.spot = to;
      return tiles - distance;
    }
    const share = tiles / distance;
    this.spot = [this.spot[0] + dx * share, this.spot[1] + dz * share];
    return -1;
  }

  /** What it does while no dino is near. */
  private beBusy(seconds: number): void {
    const { does, towards, way } = this.life;
    const [home = this.spot] = way;
    const beat = Math.sin(this.time * 3);
    if (does === 'carry' || does === 'play') {
      const pace = does === 'carry' ? WALK : WALK * 1.6;
      if (this.walkTo(this.outward ? towards : home, pace * seconds) >= 0 && seconds > 0) {
        this.outward = !this.outward;
      }
      this.hop(does === 'carry' ? 0.03 : 0.12);
      if (does === 'carry') this.wave(1.35, 1.35);
      else this.wave(beat * 0.8, -beat * 0.8);
      return;
    }
    // It may have run off a little way.
    if (this.walkTo(home, WALK * seconds) < 0) {
      this.hop(0.03);
      this.wave(-0.9, -0.9);
      return;
    }
    this.facing = this.angleTo(towards);
    if (does === 'sit') this.model.position.y = 0.1 * VILLAGE_SIZE;
    if (does === 'cook') this.wave(-0.2 + beat * 0.25, 0.1 - beat * 0.25);
    else if (does === 'guard') this.wave(-1.2, -1.2);
    else this.wave(-0.7 + Math.max(0, Math.sin(this.time * 1.3)) * (1 + beat * 0.3), -1);
    this.head.rotation.y = Math.sin(this.time * 0.9) * (does === 'guard' ? 0.8 : 0.25);
  }

  private jump(progress: number): void {
    this.facing = this.angleTo([0, 0]);
    this.model.position.y = 0.45 * Math.sin(Math.PI * Math.min(1, progress));
    this.wave(1.7, 1.7);
  }

  /** Runs with its arms in the air. */
  private panic(): void {
    const flail = Math.sin(this.time * 19) * 0.45;
    this.wave(1.6 + flail, 1.6 - flail);
    this.hop(0.1);
    this.model.rotation.z = -0.14;
  }

  /** Out of sight, but for a look around the corner now and then. */
  private hide(end: number, seconds: number): void {
    const { hiding, way } = this.life;
    const [door = this.spot] = way.slice(end);
    if (hiding?.at !== end) {
      this.model.visible = false;
      return;
    }
    const peeks = Math.sin((this.time / PEEK) * 2 * Math.PI) > 0.2;
    this.walkTo(peeks ? door : hiding.inside, WALK * 2 * seconds);
    this.model.visible = this.spot !== hiding.inside;
    if (peeks) this.facing = this.angleTo([0, 0]);
    this.wave(-1, -1);
    this.head.rotation.y = Math.sin(this.time * 6) * 0.4;
  }

  private hop(height: number): void {
    this.model.position.y = height * Math.abs(Math.sin(this.time * 11));
  }

  /** Lifts its arms by these radians from pointing forwards. */
  private wave(left: number, right: number): void {
    this.arms[0].rotation.z = left;
    this.arms[1].rotation.z = right;
  }

  private angleTo([along, aside]: Spot): number {
    return Math.atan2(aside - this.spot[1], along - this.spot[0]);
  }

  private place(): void {
    const { x, y } = besideRoad(this.exit, ...this.spot);
    this.model.position.x = x;
    this.model.position.z = y;
    this.model.rotation.y = -this.exit.heading - this.facing;
    if (!this.load) return;
    // It stays where it was dropped.
    if (this.reached > 0 || (this.scared ?? -1) >= 0) this.load.position.y = 0;
    else this.load.position.set(x, this.model.position.y + 0.82 * this.life.size * PEOPLE_SIZE, y);
  }
}
