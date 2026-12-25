import { Group, MathUtils, type Object3D, Vector3 } from 'three';
import type { MapDef } from '../../../../sim/types';
import type { ObstacleView, WorldView } from '../../../../sim/worldView';
import type { Effects } from '../../../effects';
import type { ClearingCrew, DrawnObstacle } from '../../look';
import { Footing } from './footing';
import { type Job, jobFor, type Part, type Way } from './jobs';
import { Spray } from './spray';
import { createAxe, createPick } from './tools';
import { type Spot, Worker } from './worker';

/** Seconds from one blow of a worker to its next, and when in that time it hits. */
const rhythm: Readonly<Record<Way, { readonly seconds: number; readonly hit: number }>> = {
  chop: { seconds: 0.95, hit: 0.66 },
  mine: { seconds: 1.05, hit: 0.66 },
};
const tools: Readonly<Record<Way, () => Object3D>> = { chop: createAxe, mine: createPick };

/** Tiles between a worker and the surface of what it hits. */
const REACH = 0.5;
/** Tiles that its place can move without it taking a step. */
const SLACK = 0.12;
/** Seconds of joy once an object is gone. */
const CHEER = 1.3;
/** Seconds from the first villager leaving the hut to the second. */
const DELAY = 0.45;
/** Towards the camera. */
const FRONT: Spot = { x: Math.SQRT1_2, z: Math.SQRT1_2 };

const { smoothstep, lerp } = MathUtils;
const gap = (a: Spot, b: Spot) => Math.hypot(a.x - b.x, a.z - b.z);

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
      if (this.arrive(member, task, seconds, moved)) this.work(member, task, seconds, working);
    }
    this.shake();
  }

  private chooseTask({ crew, obstacles }: WorldView, seconds: number): void {
    const { task } = this;
    if (task && this.glad === null && !obstacles.some(({ id }) => id === task.object.id)) {
      this.glad = 0;
    }
    if (this.glad !== null) {
      this.glad += seconds;
      if (this.glad < CHEER) return;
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
    for (const { worker } of this.members) worker.hold(tools[job.way]());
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
    const options = { reach: REACH, others };
    const first = this.footing.stand(object, target, { ...options, prefer: side, taken: null });
    const across = { x: -side.x, z: -side.z };
    const second = this.footing.stand(object, target, { ...options, prefer: across, taken: first });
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
    member.beat = member.index * 0.5;
    return true;
  }

  /** Goes around what stands in the way, also if that changes meanwhile. */
  private walk(member: CrewMember, to: Spot, seconds: number, moved: boolean): boolean {
    const { worker } = member;
    const end = member.route.at(-1);
    if (moved || !end || gap(end, to) > 0.01) member.route = this.footing.route(worker.at, to);
    const [next] = member.route;
    if (next && worker.walk(next, seconds)) member.route.shift();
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
      member.beat = member.index * 0.4;
      worker.rest(this.time + member.index * 0.9);
      return;
    }
    member.resting = false;
    member.beat += seconds / length;
    const beat = member.beat % 1;
    swing(worker, beat, hit, task.target.height);
    if (before < hit && beat >= hit) this.strike(worker, task);
  }

  private strike({ at }: Worker, { target, job }: Task): void {
    this.hits++;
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
      worker.face({ x: worker.at.x + FRONT.x, z: worker.at.z + FRONT.z });
      worker.cheer(age + index * 0.15);
    }
  }
}

/** Lifts the tool slowly, brings it down fast on something this high, and lets it bounce off a little. */
function swing(worker: Worker, beat: number, hit: number, height: number): void {
  const lowest = MathUtils.clamp((height * 0.6 - 0.42) / 0.6, -0.55, 0.05);
  const up = smoothstep(beat, 0.05, 0.5) * (1 - smoothstep(beat, 0.55, hit));
  const bounce = 0.18 * Math.max(0, Math.sin(((beat - hit) / (1 - hit)) * Math.PI));
  worker.pose({ lift: lerp(lowest, 2.05, up) + bounce, lean: lerp(0.22, -0.16, up) });
}

/** One of the crew, and what it is about to do. */
class CrewMember {
  readonly worker: Worker;
  readonly index: 0 | 1;
  /** At its place next to the object. */
  ready = false;
  resting = false;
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

  setOff(): void {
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
