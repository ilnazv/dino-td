import { Group, type Object3D, Vector3 } from 'three';
import type { MapDef } from '../../../../sim/types';
import type { ObstacleView, WorldView } from '../../../../sim/worldView';
import type { Effects } from '../../../effects';
import { OBSTACLE_SIZE, PEOPLE_SIZE } from '../../../sizes';
import type { ClearingCrew, DrawnObstacle } from '../../look';
import { createJungleObstacle } from '../obstacles';
import { Footing } from './footing';
import { type Job, jobFor, type Part, type Way } from './jobs';
import { FALL, lieOnBack, pickUp, pull, rhythm, scoop, swing, TURN, tugAt } from './moves';
import { Spray } from './spray';
import { createAxe, createBone, createBucket, createEgg, createPick, createTwigs } from './tools';
import { Uprooted } from './uprooted';
import { type Spot, Worker } from './worker';

const tools: Readonly<Record<Way, (() => Object3D) | null>> = {
  chop: createAxe,
  mine: createPick,
  scoop: createBucket,
  pull: null,
  carry: null,
};

/** Tiles between a worker and the surface of what it hits. */
const REACH: Readonly<Record<Way, number>> = {
  chop: 0.5 * PEOPLE_SIZE,
  mine: 0.5 * PEOPLE_SIZE,
  scoop: 0.5 * PEOPLE_SIZE,
  pull: 0.25 * PEOPLE_SIZE,
  carry: 0.3 * PEOPLE_SIZE,
};
/** Tiles between two who pull, one behind the other. */
const BEHIND = 0.38 * PEOPLE_SIZE;
/** Tiles that its place can move without it taking a step. */
const SLACK = 0.12;
/** Seconds of joy once an object is gone. */
const CHEER = 1.3;
/** Seconds from the first villager leaving the hut to the second. */
const DELAY = 0.45;
/** Towards the camera. */
const FRONT: Spot = { x: Math.SQRT1_2, z: Math.SQRT1_2 };

const gap = (a: Spot, b: Spot) => Math.hypot(a.x - b.x, a.z - b.z);

/** The direction from one spot to another, one tile long. */
function directionTo(from: Spot, to: Spot): Spot {
  const length = gap(from, to) || 1;
  return { x: (to.x - from.x) / length, z: (to.z - from.z) / length };
}

/** The spot this many tiles behind `spot`, as seen from `from`. */
function beyond(from: Spot, spot: Spot, distance: number): Spot {
  const { x, z } = directionTo(from, spot);
  return { x: spot.x + x * distance, z: spot.z + z * distance };
}

/** What someone carries away. The eggs go before the nest. */
function pieceOf({ object, share }: Task): Object3D {
  if (object.def.id === 'skeleton') return createBone();
  if (object.def.id === 'fire-pit') return createTwigs();
  return share > 0.6 ? createEgg() : createTwigs();
}

/** An object to clear, with its parts where they are on the map. */
interface Task {
  readonly object: ObstacleView;
  readonly job: Job;
  target: Part;
  places: readonly [Spot, Spot];
  /** The share for which the places were chosen. */
  share: number;
}

/** Two villagers who come out of a hut and clear the object that the player chose. */
export class Crew implements ClearingCrew {
  readonly model = new Group();
  private readonly footing: Footing;
  private readonly effects: Effects;
  private readonly members: readonly CrewMember[];
  private task: Task | null = null;
  /** Seconds since the object was gone, while they are glad about it. */
  private glad: number | null = null;
  /** What they shook, to put it straight again. */
  private shaken: Object3D | null = null;
  private sinceHit = Number.POSITIVE_INFINITY;
  private hits = 0;
  private time = 0;

  constructor(map: MapDef, effects: Effects) {
    this.footing = new Footing(map);
    this.effects = effects;
    this.members = [0, 1].map((i) => new CrewMember(i, this.footing.home));
    this.model.add(...this.members.map(({ worker }) => worker.model));
  }

  reset(): void {
    this.task = null;
    this.glad = null;
    this.shaken = null;
    for (const member of this.members) member.goInside(this.footing.home);
  }

  update(seconds: number, world: WorldView, drawn: DrawnObstacle | null): void {
    this.time += seconds;
    this.sinceHit += seconds;
    const moved = this.footing.look(world);
    this.chooseTask(world, seconds);
    this.shaken?.quaternion.identity();
    this.shaken?.scale.setScalar(1);
    this.shaken = drawn?.model ?? null;
    if (this.glad !== null) {
      this.celebrate(this.glad, seconds);
      return;
    }
    const { task } = this;
    if (!task) {
      for (const member of this.members) this.goHome(member, seconds, moved);
      return;
    }
    const share = drawn?.share ?? task.share;
    if (moved || share !== task.share) this.choosePlaces(task, share);
    // The wave in which they were sent does not count, so they wait for the next.
    const working = world.status === 'wave' && world.wave > (world.crew?.since ?? 0);
    for (const member of this.members) {
      if (member.carrying) this.goHome(member, seconds, moved);
      else if (this.arrive(member, task, seconds, moved)) this.work(member, task, seconds, working);
    }
    if (task.job.way === 'pull') this.tug(task);
    else if (task.job.way === 'chop' || task.job.way === 'mine') this.shake();
  }

  private chooseTask({ crew, obstacles }: WorldView, seconds: number): void {
    const { task } = this;
    if (task && this.glad === null && !obstacles.some(({ id }) => id === task.object.id)) {
      this.glad = 0;
      if (task.job.way === 'pull') this.uproot(task);
    }
    if (this.glad !== null) {
      this.glad += seconds;
      if (this.glad < CHEER + (task?.job.way === 'pull' ? FALL : 0)) return;
      this.glad = null;
      this.task = null;
    }
    if (crew?.obstacle === this.task?.object.id) return;
    const object = obstacles.find(({ id }) => id === crew?.obstacle);
    for (const member of this.members) member.setOff();
    if (!object) {
      this.task = null;
      return;
    }
    const job = jobFor(object.def.id);
    const nowhere = { x: 0, z: 0 };
    const target = { ...nowhere, radius: 0, height: 0 };
    this.task = { object, job, target, places: [nowhere, nowhere], share: 1 };
    this.choosePlaces(this.task, 1);
    for (const { worker } of this.members) {
      worker.hold(tools[job.way]?.() ?? null, job.way === 'scoop');
    }
  }

  private choosePlaces(task: Task, share: number): void {
    const { object, job } = task;
    const { def, tile } = object;
    const [x, z] = [tile.x + (def.width - 1) / 2, tile.y + (def.depth - 1) / 2];
    const parts = job.parts(share).map((part) => ({ ...part, x: part.x + x, z: part.z + z }));
    const target = parts.at(-1);
    if (!target) return;
    const others = parts.slice(0, -1);
    const { side } = job;
    const options = { reach: REACH[job.way], others };
    const first = this.footing.stand(object, target, { ...options, prefer: side, taken: null });
    const across = { x: -side.x, z: -side.z };
    const behind = job.way === 'pull' ? beyond(target, first, BEHIND) : null;
    const second =
      behind && this.footing.isFree(behind)
        ? behind
        : this.footing.stand(object, target, { ...options, prefer: across, taken: first });
    task.target = target;
    task.places = [first, second];
    task.share = share;
  }

  private goHome(member: CrewMember, seconds: number, moved: boolean): void {
    const { home } = this.footing;
    if (!member.worker.model.visible) return;
    if (this.walk(member, home, seconds, moved)) member.goInside(home);
  }

  /** Walks to its place, and returns whether it is there. */
  private arrive(member: CrewMember, task: Task, seconds: number, moved: boolean): boolean {
    const place = task.places[member.index];
    if (member.ready && gap(place, member.worker.at) < SLACK) return true;
    if (member.ready) member.setOff();
    if (!member.worker.model.visible) {
      member.wait -= seconds;
      if (member.wait > 0) return false;
      member.worker.model.visible = true;
    }
    if (!this.walk(member, place, seconds, moved)) return false;
    member.ready = true;
    member.beat = task.job.way === 'carry' ? 0 : member.index * 0.5;
    return true;
  }

  /** Goes around what stands in the way, also if that changes meanwhile. */
  private walk(member: CrewMember, to: Spot, seconds: number, moved: boolean): boolean {
    const { worker } = member;
    const end = member.route.at(-1);
    if (moved || !end || gap(end, to) > 0.01) member.route = this.footing.route(worker.at, to);
    const [next] = member.route;
    if (next && worker.walk(next, seconds, member.carrying ? 0.05 : undefined)) {
      member.route.shift();
    }
    return member.route.length === 0;
  }

  private work(member: CrewMember, task: Task, seconds: number, working: boolean): void {
    const { worker } = member;
    const { way } = task.job;
    worker.face(task.target);
    const { seconds: length, hit } = rhythm[way];
    const before = member.beat % 1;
    // It finishes the blow that it began, and then rests.
    if (!working && (member.resting || before + seconds / length >= 1)) {
      member.resting = true;
      // They start again one after the other.
      member.beat = task.job.way === 'carry' ? 0 : member.index * 0.4;
      worker.rest(this.time + member.index * 0.9);
      return;
    }
    member.resting = false;
    member.beat += seconds / length;
    // They pull at the same time, and otherwise take turns.
    const together = way === 'pull';
    const beat = (together ? this.time / length : member.beat) % 1;
    const last = together ? ((this.time - seconds) / length) % 1 : before;
    this.move(member, task, beat);
    if (last < hit && beat >= hit && !(together && member.index === 1))
      this.takeEffect(member, task);
    // It has straightened up again, with its hands full.
    if (way === 'carry' && member.beat >= 1) member.setOff(true);
  }

  private move({ worker, index }: CrewMember, { job, target }: Task, beat: number): void {
    const { hit } = rhythm[job.way];
    if (job.way === 'scoop') scoop(worker, beat, target, index === 0 ? 1 : -1);
    else if (job.way === 'pull') pull(worker, beat, index === 0, this.time);
    else if (job.way === 'carry') pickUp(worker, beat, hit);
    else swing(worker, beat, hit, target.height);
  }

  /** The moment at which a blow, a scoop or a pull does something. */
  private takeEffect({ worker, index }: CrewMember, task: Task): void {
    const { at } = worker;
    const { target, job } = task;
    this.hits++;
    if (job.way === 'carry') {
      worker.hold(pieceOf(task));
    } else if (job.way === 'scoop') {
      const out = Math.atan2(target.z - at.z, target.x - at.x) + (index === 0 ? TURN : -TURN);
      const hands = new Vector3(Math.cos(out) * 0.4, 0.5, Math.sin(out) * 0.4)
        .multiplyScalar(PEOPLE_SIZE)
        .add(new Vector3(at.x, 0, at.z));
      const flight = { speed: 1.3, rise: 1.5, towards: out, spread: 0.35 };
      this.effects.add(
        new Spray(hands, this.hits, { colors: job.bits, count: 12, size: 0.05, ...flight }),
      );
    } else if (job.way === 'pull') {
      this.scatter(target, job.bits, 6, 0.6);
    } else this.strike(worker, task);
  }

  /** Leaves and earth, to all sides. */
  private scatter({ x, z }: Spot, colors: readonly number[], count: number, speed: number): void {
    const flight = { speed, rise: 1.5, towards: 0, spread: Math.PI };
    this.effects.add(
      new Spray(new Vector3(x, 0.12, z), this.hits, { colors, count, size: 0.042, ...flight }),
    );
  }

  private uproot({ object, job, target, places, share }: Task): void {
    const plant = createJungleObstacle(object.def.id, share, OBSTACLE_SIZE);
    if (!plant) return;
    this.effects.add(new Uprooted(plant, target, directionTo(target, places[0])));
    this.scatter(target, job.bits, 16, 1);
  }

  /** Tips the plant towards the crew. The less is left of it, the looser it is. */
  private tug({ target, places, share }: Task): void {
    if (!this.members.some(({ ready, resting }) => ready && !resting)) return;
    const effort = tugAt((this.time / rhythm.pull.seconds) % 1);
    const { x, z } = directionTo(target, places[0]);
    const tilt = 0.12 + 0.3 * (1 - share) + 0.03 * Math.sin(this.time * 41);
    this.shaken?.quaternion.setFromAxisAngle(new Vector3(z, 0, -x), effort * tilt);
    this.shaken?.scale.setY(1 + 0.12 * effort);
  }

  private strike({ at }: Worker, { target, job }: Task): void {
    this.sinceHit = 0;
    const towards = Math.atan2(at.z - target.z, at.x - target.x);
    const out = target.radius * 0.8;
    const from = new Vector3(
      target.x + Math.cos(towards) * out,
      target.height * 0.6 + 0.05,
      target.z + Math.sin(towards) * out,
    );
    const look = { colors: job.bits, count: 8, size: 0.042 };
    const flight = { speed: 0.9, rise: 1.5, towards, spread: 1.3 };
    this.effects.add(new Spray(from, this.hits, { ...look, ...flight }));
  }

  /** The object trembles when it is hit. It must not move, because it is found by where it stands. */
  private shake(): void {
    if (this.sinceHit > 1) return;
    const tilt = 0.03 * Math.exp(-this.sinceHit * 9) * Math.sin(this.sinceHit * 55);
    this.shaken?.quaternion.setFromAxisAngle(new Vector3(0.7, 0, 0.7), tilt);
  }

  private celebrate(age: number, seconds: number): void {
    for (const member of this.members) {
      const { worker, index } = member;
      if (!member.ready) {
        // It did not get there in time.
        this.goHome(member, seconds, false);
        continue;
      }
      const fall = this.task?.job.way === 'pull' ? FALL : 0;
      if (age < fall) {
        lieOnBack(worker, age);
        continue;
      }
      worker.face({ x: worker.at.x + FRONT.x, z: worker.at.z + FRONT.z });
      worker.cheer(age - fall + index * 0.15);
    }
  }
}

/** One of the crew, and what it is about to do. */
class CrewMember {
  readonly worker: Worker;
  readonly index: 0 | 1;
  /** At its place next to the object. */
  ready = false;
  resting = false;
  /** Taking a piece home, before it comes back for the next. */
  carrying = false;
  /** Seconds until it leaves the hut. */
  wait = 0;
  /** Points that it still walks through. */
  route: Spot[] = [];
  /** Blows so far. The part after the point is how far the current one is. */
  beat = 0;

  constructor(index: number, home: Spot) {
    this.index = index === 0 ? 0 : 1;
    this.worker = new Worker(home);
    this.goInside(home);
  }

  setOff(carrying = false): void {
    this.carrying = carrying;
    this.ready = false;
    this.resting = false;
    this.route = [];
  }

  goInside(home: Spot): void {
    this.setOff();
    this.wait = this.index * DELAY;
    this.worker.at = home;
    this.worker.hold(null);
    this.worker.model.visible = false;
  }
}
