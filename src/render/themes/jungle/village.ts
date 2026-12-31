import {
  type BufferGeometry,
  Group,
  Mesh,
  MeshBasicMaterial,
  MeshLambertMaterial,
  Vector3,
} from 'three';
import type { PathPoint } from '../../../sim/path';
import { dinoStats } from '../../../sim/stats';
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
import { Raid, type Visit } from './raid';
import { type Breakable, breakables, favorites, wall } from './villageParts';
import { Villagers } from './villagers';

/** Tiles between a dino and the end of the path when the villagers notice it. */
const ALARM = 6;
/** Tiles per second. A boss is slower than this, but hurries once it is in the village, or it would take ages to leave. */
const SLOWEST = 1.5;

/**
 * The village that the dinos are after, where the road leaves the map. Each dino that gets through attacks
 * one thing only, and breaks it further the more lives it costs.
 */
export class Village implements RoadEnd {
  readonly model = new Group();
  /** Every thing on its own, so that only what breaks is built again. */
  private readonly things = new Map<Breakable, Mesh>();
  private readonly villagers: Villagers;
  private readonly boneHuts: boolean;
  private readonly exit: PathPoint;
  private readonly effects: Effects;
  private raids: Raid[] = [];
  /** How many times each thing has been broken. */
  private readonly damage = new Map<Breakable, number>();
  /** The same, with what dinos are on their way to. */
  private readonly claimed = new Map<Breakable, number>();
  private readonly stolen = new Set<Breakable>();
  /** Whether every life is lost, so that nobody comes home. */
  private lost = false;

  /** A `whole` one can be looked at from all sides, and not only by the game's camera. */
  constructor(
    map: MapDef,
    effects: Effects,
    private readonly whole = false,
  ) {
    this.exit = exitOf(map);
    this.boneHuts = map.id === 'bone-village';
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
  enter(dino: DinoModel, enemy: EnemyView, arrival: Arrival, world: WorldView): void {
    const { favorite, carriesOff } = dino.look.raid;
    const { boss, livesLost } = dinoStats(world, enemy);
    this.lost = world.lives <= 0;
    const target = this.choose(favorite);
    const visit = target && this.claim(target, livesLost, carriesOff ? dino : null);
    const pace = boss ? Math.max(enemy.speed, SLOWEST) : enemy.speed;
    const raid = new Raid(dino, pace, this.exit, arrival, visit);
    this.raids.push(raid);
    this.effects.add(raid);
  }

  update(seconds: number, nearest: number): void {
    this.raids = this.raids.filter(({ over }) => !over);
    const danger = this.raids.length > 0 || nearest < ALARM;
    this.villagers.update(seconds, danger, this.lost, (place) => this.damage.has(place));
  }

  /** Makes it whole again. */
  reset(): void {
    const broken = [...this.damage.keys()];
    this.raids = [];
    this.lost = false;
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
        .filter((thing) => broken(thing) < worst(thing))
        .sort((a, b) => broken(a) - broken(b));
      if (first) return first;
    }
    return undefined;
  }

  /** Keeps a thing for one dino, which breaks it `times` times at once, or as often as it can still break. */
  private claim(thing: Breakable, times: number, thief: DinoModel | null): Visit {
    const before = this.claimed.get(thing) ?? 0;
    const share = Math.min(times, worst(thing) - before);
    this.claimed.set(thing, before + share);
    return { ...thing.from, hit: () => this.break(thing, share, thief) };
  }

  /** `thief` is the dino if it is one that carries things off. */
  private break(thing: Breakable, times: number, thief: DinoModel | null): void {
    this.damage.set(thing, (this.damage.get(thing) ?? 0) + times);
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
    const shape = (look?.(TO_FRONT + heading, this.boneHuts) ?? new Kit()).build();
    // Each gets smaller where it stands. The fence keeps its size, so that it has no gaps and big dinos fit the gate.
    const size = wall.includes(thing) ? 1 : VILLAGE_SIZE;
    shape.translate(-thing.x, 0, -thing.z).scale(size, size, size).translate(thing.x, 0, thing.z);
    return bakeColored(shape.rotateY(-heading).translate(x, 0, y), this.whole);
  }
}

/** How many times a thing can be broken until it is in ruins. */
function worst({ states }: Breakable): number {
  return states.length - 1;
}
