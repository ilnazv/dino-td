import {
  BufferGeometry,
  Group,
  Mesh,
  MeshBasicMaterial,
  MeshLambertMaterial,
  Vector3,
} from 'three';
import type { PathPoint } from '../../../sim/path';
import type { MapDef } from '../../../sim/types';
import type { EnemyView, WorldView } from '../../../sim/worldView';
import { type Part, shapeOf } from '../../bake';
import type { DinoModel } from '../../dino';
import type { Favorite } from '../../dinos/look';
import { Burst, DustCloud, type Effects, woodChips } from '../../effects';
import type { RoadEnd } from '../look';
import { besideRoad, exitOf } from './jungleLayout';
import { look } from './proto/worlds';
import { Raid } from './raid';
import { type Breakable, breakables, favorites } from './villageParts';
import { Villagers } from './villagers';

/** How many times things can be broken before the village is in ruins. */
const TOTAL = breakables.reduce((sum, { states }) => sum + states.length - 1, 0);

/**
 * The village that the dinos are after, where the road leaves the map. Its damage follows the lives
 * lost: each dino that gets through attacks its share of the things that still stand.
 */
export class Village implements RoadEnd {
  readonly model = new Group();
  private readonly buildings = new Mesh(
    new BufferGeometry(),
    new MeshBasicMaterial({ vertexColors: true }),
  );
  private readonly villagers: Villagers;
  private readonly exit: PathPoint;
  private readonly effects: Effects;
  private raids: Raid[] = [];
  /** How many times each thing has been broken. */
  private readonly damage = new Map<Breakable, number>();
  /** The same, with what dinos are on their way to. */
  private readonly claimed = new Map<Breakable, number>();
  private readonly stolen = new Set<Breakable>();

  constructor(map: MapDef, effects: Effects) {
    this.exit = exitOf(map);
    this.effects = effects;
    this.villagers = new Villagers(this.exit);
    this.model.add(this.buildings, this.villagers.model);
    this.build();
    if (look) this.model.visible = false;
  }

  /** Lets in a dino that got through, after walking `distance` along the path. */
  enter(
    dino: DinoModel,
    { speed }: EnemyView,
    distance: number,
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
    const raid = new Raid(dino, speed, this.exit, distance, visits);
    this.raids.push(raid);
    this.effects.add(raid);
  }

  update(seconds: number): void {
    this.raids = this.raids.filter(({ over }) => !over);
    this.villagers.update(seconds, this.raids.length > 0, sum(this.damage) < TOTAL);
  }

  /** Makes it whole again. */
  reset(): void {
    this.raids = [];
    this.damage.clear();
    this.claimed.clear();
    this.stolen.clear();
    this.villagers.reset();
    this.build();
  }

  private choose(favorite: Favorite): Breakable | undefined {
    return [...favorites[favorite], ...breakables].find(
      (thing) => (this.claimed.get(thing) ?? 0) < thing.states.length - 1,
    );
  }

  /** `thief` is the dino if it is one that carries things off. */
  private break(thing: Breakable, times: number, thief: DinoModel | null): void {
    add(this.damage, thing, times);
    if (thief && thing.loot) {
      this.stolen.add(thing);
      const load = new Group();
      for (const [shape, color] of thing.loot.load()) {
        load.add(new Mesh(shape, new MeshLambertMaterial({ color, flatShading: true })));
      }
      thief.carry(load);
    }
    this.build();
    const { x, y } = besideRoad(this.exit, thing.x, thing.z);
    const at = new Vector3(x, 0, y);
    this.effects.add(new DustCloud(at, thing.size));
    this.effects.add(new Burst(at.clone().setY(0.2), woodChips));
  }

  /** Joins everything into one shape. It is built facing +x and then turned to the road's direction. */
  private build(): void {
    const parts: Part[] = [];
    for (const thing of breakables) {
      const look = this.stolen.has(thing)
        ? thing.loot?.crumbs
        : thing.states[this.damage.get(thing) ?? 0];
      parts.push(...(look?.() ?? []));
    }
    const { x, y, heading } = this.exit;
    for (const [shape] of parts) shape.rotateY(-heading).translate(x, 0, y);
    this.buildings.geometry.dispose();
    this.buildings.geometry = shapeOf(parts);
  }
}

function add(counts: Map<Breakable, number>, thing: Breakable, times = 1): void {
  counts.set(thing, (counts.get(thing) ?? 0) + times);
}

function sum(counts: ReadonlyMap<Breakable, number>): number {
  return [...counts.values()].reduce((total, count) => total + count, 0);
}
