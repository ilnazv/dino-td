import { Group, MathUtils, type Quaternion, Vector3 } from 'three';
import { isInAir } from '../sim/air';
import { isBelow, tunnelsOf } from '../sim/dig';
import { bedInWave, sideTracksOf } from '../sim/eruptions';
import { tilesFromWater } from '../sim/flood';
import { pathLength } from '../sim/path';
import { shortcutOf } from '../sim/shortcut';
import { dinoStats } from '../sim/stats';
import { STEP_SECONDS } from '../sim/time';
import type { MapDef, Vec2 } from '../sim/types';
import type { EnemyView, WorldView } from '../sim/worldView';
import { Burrower } from './burrow';
import { DefeatShow } from './defeat';
import { type Coat, DinoModel } from './dino';
import { Dripper } from './drip';
import type { Effects } from './effects';
import { crouchAt } from './eggs';
import { Fumes } from './fumes';
import { HealthBar } from './healthBar';
import { HonkRings } from './honkRings';
import { CORNER, laneOf, roadSpot, type SideWay, sideWayOf, walkedOn, waySpot } from './lanes';
import { LooseEarth } from './looseEarth';
import { LoosePlate } from './loosePlate';
import { grit, type PuffKind, Puffs, roundPuff } from './puffs';
import { TarHands } from './tarHands';
import type { DinoChoice, RoadEnd } from './themes/look';
import type { Aim } from './towers/look';
import { type FromWater, Wader, type Wading } from './wade';

/** Sums of small numbers are not exact. */
const ROUNDING = 1e-6;

/** How far the rings of a roar that floods the banks spread, in tiles. */
const ROAR_RINGS = 5;
/** Seconds in which a dino changes from walking to charging or honking, and back. */
const GAIT_CHANGE = 0.18;
const DUST = 9;
const dust: PuffKind = {
  shape: roundPuff,
  colors: [0xd9c7a2, 0xb9a783],
  size: 0.1,
  life: 0.6,
};

/** How high a dino is when it is dropped, in tiles. */
export const DROP_HEIGHT = 0.7;

const PLATES = 16;
const plates: PuffKind = {
  shape: grit,
  colors: [0x8fa0b8, 0xdfe6f2, 0x6f7f9a],
  size: 0.085,
  life: 0.9,
  gravity: 7,
};

interface Dino {
  /** Its health says how it left the world: at 0 or less it was defeated, otherwise it escaped. */
  readonly enemy: EnemyView;
  readonly body: DinoModel;
  readonly bar: HealthBar;
  readonly dripper: Dripper;
  readonly wader: Wader;
  /** How much it dives or swims, from 0 to 1. */
  wet: number;
  readonly wading: Wading;
  /** Only if it is one that digs. */
  readonly burrower: Burrower | null;
  /** How far it is below ground, from 0 to 1. */
  below: number;
  /** The dino that hangs from its feet. */
  load: DinoModel | null;
  /** Steps that it falls in all, if it was dropped. */
  readonly falls: number;
  /** How far to the side of the middle of the road it walks. Only for show. */
  readonly aside: number;
  /** Tiles walked along the path, as drawn. */
  distance: number;
  /** The way around a lava bed that it takes now. */
  sideWay: SideWay | null;
  /** Tiles that it has walked more than its distance says, on earlier side tracks. */
  further: number;
  /** Its health in the previous frame, with what it lost to harm over time, to notice when a hit takes some. */
  health: number;
  /** Seconds since that last happened. */
  sinceHit: number;
  /** Seconds since one of its plates was knocked off. */
  sincePlate: number;
  /** Whether tar held it in the previous frame. */
  held: boolean;
  /** The part of the next bit of fumes that is due, and the same for flames. */
  fumes: number;
  flames: number;
  magic: number;
  /** How much it charges, from 0 to 1. */
  charge: number;
  /** How much it honks, from 0 to 1. */
  honk: number;
  /** How much it crouches to lay eggs, from 0 to 1. */
  crouch: number;
  /** Whether brew has broken its armor before. */
  cracked: boolean;
}

/** What a dino is covered in. Only one thing shows at a time, the worst first. */
function coatOf({ poison, burning, brew, slowPercent }: EnemyView): Coat | null {
  if (poison) return 'poison';
  if (burning > 0) return 'hot';
  if (brew) return 'brewed';
  return slowPercent > 0 ? 'tar' : null;
}

/** How high its middle is while it is in the air, in tiles, or else 0. */
function heightOf({ model, look, size }: DinoModel): number {
  const isAbove = size.flies || model.position.y > 0;
  return isAbove ? model.position.y + size.middle * look.scale : 0;
}

/** Poses a dino that hangs from the feet of another one, which has flown this far. */
export function hang(load: DinoModel, distance: number): void {
  const kick = Math.sin(distance * 7);
  load.model.rotation.z = -0.12 + 0.1 * Math.sin(distance * 3);
  load.pose({
    neckYaw: 0.5 * Math.sin(distance * 2),
    jaw: 0.2,
    arms: [0.5 * kick, -0.5 * kick],
    tail: () => [0.2 * kick, -0.3],
  });
  load.dangle((leg) => [0.35 + (leg === 0 ? 0.35 : -0.35) * kick, 0.8, -0.6]);
}

/**
 * Draws the dinos. When one loses health, it flinches and its health bar drops. One that leaves the
 * world goes down, if it was defeated, or else goes on into what stands at the end of the road.
 */
export class Herd {
  readonly model = new Group();
  /** Drawn on its own, next to the dinos. */
  readonly fumes = new Fumes();
  readonly earth = new LooseEarth();
  private readonly dinos = new Map<number, Dino>();
  private readonly path: readonly Vec2[];
  private readonly effects: Effects;
  private readonly facing: Quaternion;
  private readonly roadEnd: RoadEnd;
  private readonly looks: DinoChoice;
  private readonly land: Pick<MapDef, 'river' | 'softGround' | 'flight'>;
  /** As it is in the latest frame. */
  private fromWater: FromWater = () => Number.POSITIVE_INFINITY;

  /** `facing` is the camera's rotation, for the health bars. `looks` is the theme's choice. */
  constructor(
    path: readonly Vec2[],
    effects: Effects,
    facing: Quaternion,
    roadEnd: RoadEnd,
    looks: DinoChoice = {},
    land: Pick<MapDef, 'river' | 'softGround' | 'flight'> = {},
  ) {
    this.path = path;
    this.effects = effects;
    this.facing = facing;
    this.roadEnd = roadEnd;
    this.looks = looks;
    this.land = land;
  }

  /**
   * Moves every dino, shows what hits did to them, and lets go of those that are defeated or escaped.
   * `blend` is how far to draw between the previous step (0) and the latest (1).
   */
  update(world: WorldView, blend: number, seconds: number): void {
    const alive = new Set(world.enemies);
    this.fromWater = (spot) => tilesFromWater(world, spot);
    for (const enemy of world.enemies) {
      const dino = this.dinos.get(enemy.id) ?? this.add(world, enemy);
      this.charge(dino, seconds);
      this.honk(world, dino, seconds);
      this.lay(world, dino);
      dino.distance = MathUtils.lerp(enemy.previousDistance, enemy.distance, blend);
      this.takeSideWay(world, dino);
      this.place(world, dino, blend);
      this.swing(dino);
      this.dig(world, dino, seconds);
    }
    for (const [id, dino] of this.dinos) {
      const { enemy, body, bar, distance } = dino;
      const health = enemy.health + enemy.suffered;
      dino.sinceHit = health < dino.health - ROUNDING ? 0 : dino.sinceHit + seconds;
      dino.health = health;
      dino.sincePlate = this.losePlates(dino) ? 0 : dino.sincePlate + seconds;
      const defeated = enemy.health <= 0;
      const escaped = !defeated && !alive.has(enemy);
      // One that falls or leaves does not flinch as well, or it would be stuck like that.
      const sinceHit = defeated || escaped ? Number.POSITIVE_INFINITY : dino.sinceHit;
      body.paint(coatOf(enemy), sinceHit);
      // Only what harms it makes it flash.
      body.flinch(defeated || escaped ? sinceHit : Math.min(sinceHit, dino.sincePlate));
      const { x, z } = body.model.position;
      bar.update(x, z, enemy.health / dinoStats(world, enemy).health);
      // Nothing harms it there, and the bar would float on the water or the ground.
      if ((dino.wading === 'dives' && dino.wet > 0.5) || dino.below > 0.5)
        bar.model.visible = false;
      const at = new Vector3(x, heightOf(body) * 0.75, z);
      if (enemy.poison) dino.fumes = this.fumes.rise('poison', at, dino.fumes, seconds);
      if (enemy.burning > 0) dino.flames = this.fumes.rise('fire', at, dino.flames, seconds);
      if (enemy.brew) dino.magic = this.fumes.rise('magic', at, dino.magic, seconds);
      if (enemy.brew && !dino.cracked) this.crack(world, dino);
      if (enemy.held > 0 && !dino.held) this.hold(dino);
      dino.held = enemy.held > 0;
      if (!defeated && !escaped) continue;
      this.dinos.delete(id);
      this.model.remove(body.model, bar.model);
      if (defeated) {
        const spreads = enemy.poison?.poison.spreads;
        if (spreads) this.fumes.burst(at, spreads);
        const { defeats } = body.look;
        const defeat = defeats[id % defeats.length] ?? defeats[0];
        this.effects.add(new DefeatShow(body, defeat, id % 2 === 0 ? 1 : -1));
      } else {
        body.charge(0);
        body.honk(0);
        this.roadEnd.enter(body, enemy, { distance, aside: dino.aside }, world);
      }
    }
    this.fumes.update(seconds);
    this.earth.update(seconds);
  }

  /** Where a dino is, and how high its middle is if it is in the air, or null once it is gone. */
  positionOf(id: number): Aim | null {
    const body = this.dinos.get(id)?.body;
    if (!body) return null;
    const { x, z } = body.model.position;
    const height = heightOf(body);
    return height > 0 ? { x, y: z, height } : { x, y: z };
  }

  /** Where the mouth of a dino is as it is drawn now, or null once it is gone. */
  mouthOf(id: number): Vector3 | null {
    const body = this.dinos.get(id)?.body;
    if (!body) return null;
    const { healthBar } = body.look;
    return body.model.localToWorld(new Vector3(0.5, healthBar.above * 0.72, 0));
  }

  /** Tiles between the end of the path and the dino closest to it, or Infinity if there is none. */
  nearestToEnd(): number {
    const furthest = Math.max(...[...this.dinos.values()].map(({ distance }) => distance));
    return pathLength(this.path) - furthest;
  }

  clear(): void {
    this.dinos.clear();
    this.model.clear();
    this.fumes.clear();
    this.earth.clear();
  }

  private add(world: WorldView, enemy: EnemyView): Dino {
    const { id } = enemy.def;
    const { dives, swims, digs, carries, health } = dinoStats(world, enemy);
    const wading = dives ? 'dives' : swims ? 'swims' : 'wades';
    const body = new DinoModel(id, this.looks[id]);
    const load =
      carries && enemy.loaded
        ? new DinoModel(carries.enemy.id, this.looks[carries.enemy.id])
        : null;
    body.hold(load);
    const dino: Dino = {
      enemy,
      body,
      bar: new HealthBar(body.look.healthBar, this.facing),
      dripper: new Dripper(),
      wader: new Wader(wading, body.look.scale),
      wading,
      burrower: digs
        ? new Burrower(tunnelsOf({ path: this.path, ...this.land }), body.look.scale)
        : null,
      below: 0,
      load,
      falls: enemy.falling,
      aside: laneOf(enemy.id, body.look.halfWidth * body.look.scale),
      wet: 0,
      distance: 0,
      sideWay: null,
      further: 0,
      health,
      sinceHit: Number.POSITIVE_INFINITY,
      sincePlate: Number.POSITIVE_INFINITY,
      held: false,
      fumes: 0,
      flames: 0,
      magic: 0,
      charge: 0,
      honk: 0,
      crouch: 0,
      cracked: false,
    };
    this.dinos.set(enemy.id, dino);
    this.model.add(dino.body.model, dino.bar.model);
    return dino;
  }

  /** Finds out whether it walks around a lava bed, from the bend before the fork to the one after the way back. */
  private takeSideWay(world: WorldView, dino: Dino): void {
    const { map } = world.level;
    const { distance, enemy, sideWay } = dino;
    const stats = dinoStats(world, enemy);
    if (!map.lavaBeds || stats.flies || shortcutOf(map, stats)) return;
    const taken = sideTracksOf(map).find((track, bed) => {
      const { leaves, returns } = track;
      if (distance <= leaves - CORNER || distance >= returns + CORNER) return false;
      if (distance <= leaves) return bedInWave(world.level, bed, world.wave) === 'lava';
      return enemy.sideTrack === bed || (distance >= returns && sideWay?.track === track);
    });
    const way = taken ? sideWayOf(map.path, taken) : null;
    if (way === sideWay) return;
    // Its legs must not jump when it is back on the road.
    if (sideWay) dino.further += walkedOn(sideWay, distance) - distance;
    dino.sideWay = way;
  }

  /** Lets what it carries kick and look around, until it lets go. */
  private swing(dino: Dino): void {
    const { enemy, body, load, distance } = dino;
    if (!load) return;
    if (enemy.loaded) hang(load, distance);
    else {
      body.hold(null);
      dino.load = null;
    }
  }

  /** Lets it start and stop charging smoothly. It kicks up dust when it starts. */
  private charge(dino: Dino, seconds: number): void {
    const { enemy, body } = dino;
    const until = enemy.charging ? 1 : 0;
    if (dino.charge === until || seconds === 0) return;
    if (dino.charge === 0) {
      const flying = new Puffs(dust, DUST);
      flying.burst(body.model.position.clone().setY(0.12), DUST, 0.9, 0.5);
      flying.finish();
      this.effects.add(flying);
    }
    const change = seconds / GAIT_CHANGE;
    dino.charge = MathUtils.clamp(dino.charge + (until ? change : -change), 0, 1);
    body.charge(dino.charge);
  }

  /** Lets it raise its head to honk, with rings of sound, or to spit, and lower it again. One that was dug out is dazed. */
  private honk(world: WorldView, dino: Dino, seconds: number): void {
    const { enemy, body } = dino;
    const until = enemy.honking > 0 || enemy.aiming > 0 || enemy.stunned > 0 ? 1 : 0;
    if (dino.honk === until || seconds === 0) return;
    const { honk, lays, floods } = dinoStats(world, enemy);
    const radius = floods ? ROAR_RINGS : (honk ?? lays?.scream)?.radius;
    if (dino.honk === 0 && radius) {
      this.effects.add(new HonkRings(body.model.position, radius));
    }
    const change = seconds / GAIT_CHANGE;
    dino.honk = MathUtils.clamp(dino.honk + (until ? change : -change), 0, 1);
    body.honk(dino.honk);
  }

  /** Lets one that digs go below where the ground is soft, and come up again. */
  private dig(world: WorldView, dino: Dino, seconds: number): void {
    const { enemy, body, burrower, distance } = dino;
    if (!burrower) return;
    const { earth, effects } = this;
    const below = burrower.update(
      body.model,
      distance,
      isBelow(world, enemy),
      seconds,
      earth,
      effects,
    );
    if (below === dino.below) return;
    dino.below = below;
    body.swim(below);
  }

  /** Lets it crouch while it lays eggs. */
  private lay(world: WorldView, dino: Dino): void {
    const { enemy, body } = dino;
    const { lays } = dinoStats(world, enemy);
    if (!lays) return;
    const since = enemy.laying > 0 ? lays.standsSeconds - enemy.laying * STEP_SECONDS : 0;
    const crouch = crouchAt(since);
    // Setting it again would undo how it screams.
    if (crouch === dino.crouch) return;
    dino.crouch = crouch;
    body.lay(crouch);
  }

  /** Lets the plates fly off that hits have knocked off, and tells whether there were any. */
  private losePlates({ enemy, body }: Dino): boolean {
    const lost = body.keepPlates(enemy.plates);
    lost.forEach((plate, i) => {
      const side = (enemy.plates + i) % 2 === 0 ? 1 : -1;
      this.effects.add(new LoosePlate(plate, body.model.quaternion, side));
    });
    return lost.length > 0;
  }

  /** Lets pieces of its armor fly off, if it has any. More of them if it loses all of it. */
  private crack(world: WorldView, dino: Dino): void {
    dino.cracked = true;
    const { enemy, body } = dino;
    if (!enemy.brew || dinoStats(world, enemy).armor === 0) return;
    const count = Math.round((PLATES * enemy.brew.armorPercent) / 100);
    const flying = new Puffs(plates, count);
    flying.burst(body.model.position.clone().setY(0.6), count, 1.6, 2.6);
    flying.finish();
    this.effects.add(flying);
  }

  /** Shows tar holding on to its feet for as long as that lasts. */
  private hold({ enemy, body }: Dino): void {
    const { halfWidth, scale } = body.look;
    const isHeld = () => enemy.held > 0 && this.dinos.has(enemy.id);
    this.effects.add(new TarHands(body.model.position, halfWidth * scale, isHeld));
  }

  private place(world: WorldView, dino: Dino, blend: number): void {
    const { enemy, body, dripper, wader, aside, distance, sideWay } = dino;
    const { path, land } = this;
    const point = sideWay
      ? roadSpot(sideWay.path, walkedOn(sideWay, distance), aside)
      : waySpot({ path, ...land }, dinoStats(world, enemy), distance, aside);
    const drips = coatOf(enemy) === 'tar';
    body.model.position.set(point.x, 0, point.y);
    body.model.rotation.set(0, -point.heading, 0);
    body.walk(dino.further + (sideWay ? walkedOn(sideWay, distance) : distance));
    if (isInAir(world, enemy)) {
      this.fall(dino, blend);
      return;
    }
    dripper.update(body.model, distance, drips, this.effects);
    const { halfWidth, scale } = body.look;
    const wet = wader.update(body.model, this.fromWater, distance, halfWidth * scale, this.effects);
    if (wet === dino.wet) return;
    dino.wet = wet;
    body.swim(wet);
  }

  /** Lets one that was dropped fall faster and faster. */
  private fall({ enemy, body, falls }: Dino, blend: number): void {
    if (falls === 0) return;
    const gone = 1 - Math.max(0, enemy.falling - blend) / falls;
    body.model.position.y = DROP_HEIGHT * (1 - Math.min(1, gone) ** 2);
  }
}
