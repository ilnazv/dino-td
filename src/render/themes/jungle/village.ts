import {
  type BufferGeometry,
  Group,
  Mesh,
  MeshBasicMaterial,
  MeshLambertMaterial,
  Vector3,
} from 'three';
import type { PathPoint } from '../../../sim/path';
import type { MapDef } from '../../../sim/types';
import type { EnemyView, WorldView } from '../../../sim/worldView';
import { bakeColored } from '../../bake';
import type { DinoModel } from '../../dino';
import type { Favorite } from '../../dinos/look';
import { Burst, DustCloud, type Effects, woodChips } from '../../effects';
import { VILLAGE_SIZE } from '../../sizes';
import { Kit } from '../../towers/kit';
import type { Arrival, RoadEnd } from '../look';
import { TO_FRONT } from './foliage';
import { besideRoad, exitOf } from './jungleLayout';
import { Raid } from './raid';
import { type Breakable, breakables, favorites, wall } from './villageParts';
import { Villagers } from './villagers';

/** How many times things can be broken before the village is in ruins. */
const TOTAL = breakables.reduce((sum, { states }) => sum + states.length - 1, 0);

/** Tiles between a dino and the end of the path when the villagers notice it. */
const ALARM = 6;
/** Tiles per second. A boss is slower than this, but hurries once it is in the village, or it would wreck it for minutes. */
const SLOWEST = 1.5;

/**
 * The village that the dinos are after, where the road leaves the map. Its damage follows the lives
 * lost: each dino that gets through attacks its share of the things that still stand.
 */
export class Village implements RoadEnd {
  readonly model = new Group();
  /** Every thing on its own, so that only what breaks is built again. */
  private readonly things = new Map<Breakable, Mesh>();
  private readonly villagers: Villagers;
  private readonly exit: PathPoint;
  private readonly effects: Effects;
  private raids: Raid[] = [];
  /** How many times each thing has been broken. */
  private readonly damage = new Map<Breakable, number>();
  /** The same, with what dinos are on their way to. */
  private readonly claimed = new Map<Breakable, number>();
  private readonly stolen = new Set<Breakable>();

  /** A `whole` one can be looked at from all sides, and not only by the game's camera. */
  constructor(
    map: MapDef,
    effects: Effects,
    private readonly whole = false,
  ) {
    this.exit = exitOf(map);
    this.effects = effects;
    this.villagers = new Villagers(this.exit);
    const buildings = new Group();
    const material = new MeshBasicMaterial({ vertexColors: true });
    for (const thing of breakables) {
      const mesh = new Mesh(this.build(thing), material);
      this.things.set(thing, mesh);
      buildings.add(mesh);
    }
    this.model.add(buildings, this.villagers.model);
  }

  /** Lets in a dino that got through. */
  enter(
    dino: DinoModel,
    { def, speed }: EnemyView,
    arrival: Arrival,
    { lives, level }: WorldView,
  ): void {
    const { favorite, carriesOff } = dino.look.raid;
    const due = Math.round((1 - lives / level.startingLives) * TOTAL);
    const targets = new Map<Breakable, number>();
    for (let count = sum(this.claimed); count < due; count++) {
      const target = this.choose(favorite);
      if (!target) break;
      add(this.claimed, target);
      add(targets, target);
    }
    const visits = [...targets].map(([thing, times]) => ({
      ...thing.from,
      hit: () => this.break(thing, times, carriesOff ? dino : null),
    }));
    const pace = def.boss ? Math.max(speed, SLOWEST) : speed;
    const raid = new Raid(dino, pace, this.exit, arrival, visits);
    this.raids.push(raid);
    this.effects.add(raid);
  }

  update(seconds: number, nearest: number): void {
    this.raids = this.raids.filter(({ over }) => !over);
    const danger = this.raids.length > 0 || nearest < ALARM;
    const ruined = sum(this.damage) === TOTAL;
    this.villagers.update(seconds, danger, ruined, (place) => this.damage.has(place));
  }

  /** Makes it whole again. */
  reset(): void {
    const broken = [...this.damage.keys()];
    this.raids = [];
    this.damage.clear();
    this.claimed.clear();
    this.stolen.clear();
    this.villagers.reset();
    for (const thing of broken) this.rebuild(thing);
  }

  /** One of its favorites that is not in ruins yet, or anything else. What is least broken comes first. */
  private choose(favorite: Favorite): Breakable | undefined {
    const broken = (thing: Breakable) => this.claimed.get(thing) ?? 0;
    for (const things of [favorites[favorite], breakables]) {
      const [first] = things
        .filter((thing) => broken(thing) < thing.states.length - 1)
        .sort((a, b) => broken(a) - broken(b));
      if (first) return first;
    }
    return undefined;
  }

  /** `thief` is the dino if it is one that carries things off. */
  private break(thing: Breakable, times: number, thief: DinoModel | null): void {
    add(this.damage, thing, times);
    if (thief && thing.loot) {
      this.stolen.add(thing);
      const material = new MeshLambertMaterial({ vertexColors: true, flatShading: true });
      const load = new Group().add(new Mesh(thing.loot.load().build(), material));
      thief.carry(load);
    }
    this.rebuild(thing);
    const { x, y } = besideRoad(this.exit, thing.x, thing.z);
    const at = new Vector3(x, 0, y);
    this.effects.add(new DustCloud(at, thing.size));
    this.effects.add(new Burst(at.clone().setY(0.2), woodChips));
  }

  private rebuild(thing: Breakable): void {
    const mesh = this.things.get(thing);
    if (!mesh) return;
    mesh.geometry.dispose();
    mesh.geometry = this.build(thing);
  }

  /** What is left of a thing. It is built facing +x and then turned to the road's direction. */
  private build(thing: Breakable): BufferGeometry {
    const look = this.stolen.has(thing)
      ? thing.loot?.crumbs
      : thing.states[this.damage.get(thing) ?? 0];
    const { x, y, heading } = this.exit;
    const shape = (look?.(TO_FRONT + heading) ?? new Kit()).build();
    // Each gets smaller where it stands. The fence keeps its size, so that it has no gaps and big dinos fit the gate.
    const size = wall.includes(thing) ? 1 : VILLAGE_SIZE;
    shape.translate(-thing.x, 0, -thing.z).scale(size, size, size).translate(thing.x, 0, thing.z);
    return bakeColored(shape.rotateY(-heading).translate(x, 0, y), this.whole);
  }
}

function add(counts: Map<Breakable, number>, thing: Breakable, times = 1): void {
  counts.set(thing, (counts.get(thing) ?? 0) + times);
}

function sum(counts: ReadonlyMap<Breakable, number>): number {
  return [...counts.values()].reduce((total, count) => total + count, 0);
}
