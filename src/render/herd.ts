import { Group, MathUtils, type Quaternion, Vector3 } from 'three';
import { isInAir } from '../sim/air';
import { sizeOf } from '../sim/bones';
import { isDiving } from '../sim/combat';
import { isBelow, tunnelsOf } from '../sim/dig';
import { bedInWave, sideTracksOf } from '../sim/eruptions';
import { tilesFromWater } from '../sim/flood';
import { pathLength } from '../sim/path';
import { tilesFromRiver } from '../sim/river';
import { placeOf, shortcutOf } from '../sim/shortcut';
import { isSeen } from '../sim/sight';
import { slabsLeft } from '../sim/slabs';
import { dinoStats } from '../sim/stats';
import { STEP_SECONDS } from '../sim/time';
import type { MapDef, Vec2 } from '../sim/types';
import type { EnemyView, WorldView } from '../sim/worldView';
import { BonesOnRoad, bonesAside, peckAt } from './bones';
import { Burrower } from './burrow';
import { rakeAt } from './claws';
import { StolenCoins, spilledCoins } from './coins';
import { breakCrust } from './crust';
import { DefeatShow } from './defeat';
import { devourAt, lungeAt, Swallowed } from './devour';
import { type Coat, DinoModel } from './dino';
import { Dripper } from './drip';
import type { Effects } from './effects';
import { crouchAt } from './eggs';
import { besideDino, FallingSlab } from './fallingSlab';
import { FireStep } from './fireSteps';
import { Fumes } from './fumes';
import { HealthBar } from './healthBar';
import { HonkRings } from './honkRings';
import { Landing } from './landing';
import {
  CORNER,
  laneOf,
  roadSpot,
  type SideWay,
  sideWayOf,
  walkedOn,
  waySpot,
  widestLane,
} from './lanes';
import { LooseEarth } from './looseEarth';
import { LoosePlate } from './loosePlate';
import { Pressing } from './pressing';
import { grit, type PuffKind, Puffs, roundPuff } from './puffs';
import { RoarShadow, RoarWaves, roarAt, turnTowards } from './roar';
import { shieldHit } from './shieldHit';
import { footAt, StompShadow, stompEffects } from './stomp';
import { stanceAt, swingTail } from './swing';
import { TarHands } from './tarHands';
import type { DinoChoice, RoadEnd } from './themes/look';
import type { Aim } from './towers/look';
import { type FromWater, Wader, type Wading } from './wade';
import { WarmGround } from './warmth';

/** Sums of small numbers are not exact. */
const ROUNDING = 1e-6;

/** How far the rings of a roar that floods the banks spread, in tiles. */
const ROAR_RINGS = 5;
/** Seconds in which a dino changes from walking to charging or honking, and back. */
const GAIT_CHANGE = 0.18;
/** Tiles that its feet step for each radian that it turns on the spot. */
const TURN_STEPS = 0.25;
/** Tiles from one that eats bones to them. */
const FOOD_AHEAD = 0.4;
/** Seconds in which one that eats bones grows from one size to the next. */
const GROWS = 0.35;
/** The part of the way over ice that a dino slides, without steps. */
const SLIDES = 0.65;
/** How far a roar shakes a dino up and down, in tiles. */
const SHAKES = 0.018;
const DUST = 9;
/** Money in a bag that looks full. */
const FULL_BAG = 16;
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
  readonly landing: Landing | null;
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
  aside: number;
  readonly pressing: Pressing;
  /** Tiles walked along the path, as drawn. */
  distance: number;
  /** The way around a lava bed that it takes now. */
  sideWay: SideWay | null;
  /** Tiles that it has walked more than its distance says, on earlier side tracks. */
  further: number;
  /** The same when it was last put in its place, and how much of it the dino has slid over ice. */
  placedAt: number;
  slid: number;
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
  healing: number;
  /** The ground that it warms, if it is one that does. */
  readonly ground: WarmGround | null;
  /** How much it charges, from 0 to 1. */
  charge: number;
  /** How much it honks, from 0 to 1. */
  honk: number;
  /** How much it stands to swing its tail or drag its claws, from 0 to 1. */
  stance: number;
  /** How far its foot is up to stamp, from 0 to 1. */
  foot: number;
  /** Whether a shadow shows where it will stamp. */
  stomping: boolean;
  /** Whether it was about to roar at towers in the previous frame, or did. */
  roars: 'no' | 'soon' | 'now';
  /** Whether it stood to devour another dino in the previous frame, and where that was. */
  devours: boolean;
  prey: Vec2;
  /** How much it crouches to lay eggs, from 0 to 1. */
  crouch: number;
  /** The money in its bag in the previous frame. */
  loot: number;
  /** How far its head is down at its food, from 0 to 1, and how far to the side that is. */
  pecks: number;
  foodAside: number;
  /** How big it is, where 1 is what it was when it came. */
  size: number;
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
  readonly bones: BonesOnRoad;
  private readonly dinos = new Map<number, Dino>();
  /** The tiles on which slabs land that have just come off, by the id of the dino. Null for one that lands nowhere. */
  private readonly landings = new Map<number, (Vec2 | null)[]>();
  private readonly path: readonly Vec2[];
  private readonly effects: Effects;
  private readonly facing: Quaternion;
  private readonly roadEnd: RoadEnd;
  private readonly looks: DinoChoice;
  private readonly land: Pick<MapDef, 'river' | 'softGround' | 'flight' | 'lavaBeds'>;
  /** As it is in the latest frame. */
  private fromWater: FromWater = () => Number.POSITIVE_INFINITY;

  /** `facing` is the camera's rotation, for the health bars. `looks` is the theme's choice. */
  constructor(
    path: readonly Vec2[],
    effects: Effects,
    facing: Quaternion,
    roadEnd: RoadEnd,
    looks: DinoChoice = {},
    land: Pick<MapDef, 'river' | 'softGround' | 'flight' | 'lavaBeds'> = {},
  ) {
    this.path = path;
    this.effects = effects;
    this.facing = facing;
    this.roadEnd = roadEnd;
    this.looks = looks;
    this.land = land;
    this.bones = new BonesOnRoad({ path, ...land }, effects, looks);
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
      this.steal(world, dino);
      this.eat(world, dino, seconds);
      this.press(world, dino, seconds);
      dino.distance =
        MathUtils.lerp(enemy.previousDistance, enemy.distance, blend) + dino.pressing.along;
      this.takeSideWay(world, dino);
      this.place(world, dino, blend);
      this.swingClub(world, dino, blend);
      this.swing(dino);
      this.stomp(world, dino, blend);
      this.roar(world, dino, blend);
      this.devour(world, dino, blend);
      this.rake(world, dino, blend);
      if (dino.body.isBare) for (const at of dino.body.landed()) this.effects.add(new FireStep(at));
      this.dig(world, dino, seconds);
    }
    for (const [id, dino] of this.dinos) {
      const { enemy, body, bar, distance } = dino;
      const health = enemy.health + enemy.suffered;
      dino.sinceHit = health < dino.health - ROUNDING ? 0 : dino.sinceHit + seconds;
      dino.health = health;
      dino.sincePlate = this.losePlates(world, dino) ? 0 : dino.sincePlate + seconds;
      const defeated = enemy.health <= 0;
      const escaped = !defeated && !alive.has(enemy);
      // One that falls or leaves does not flinch as well, or it would be stuck like that.
      const sinceHit = defeated || escaped ? Number.POSITIVE_INFINITY : dino.sinceHit;
      // One that falls or gets through is in plain view.
      const hidden = !defeated && !escaped && !isSeen(world, enemy);
      body.hide(hidden && dinoStats(world, enemy).hides === true);
      body.dim(hidden);
      body.paint(coatOf(enemy), sinceHit);
      // Only what harms it makes it flash.
      body.flinch(defeated || escaped ? sinceHit : Math.min(sinceHit, dino.sincePlate));
      const share = enemy.health / dinoStats(world, enemy).health;
      const { under } = body.look;
      if (under && share < under.health && !defeated && !body.isBare)
        breakCrust(body, this.effects);
      const { x, z } = body.model.position;
      bar.update(x, z, share, dino.size);
      // Nothing harms it there, and the bar would float on the water or the ground.
      if ((dino.wading === 'dives' && dino.wet > 0.5) || dino.below > 0.5)
        bar.model.visible = false;
      if (hidden && dinoStats(world, enemy).hides) bar.model.visible = false;
      const at = new Vector3(x, heightOf(body) * 0.75, z);
      if (enemy.poison) dino.fumes = this.fumes.rise('poison', at, dino.fumes, seconds);
      if (enemy.burning > 0) dino.flames = this.fumes.rise('fire', at, dino.flames, seconds);
      if (enemy.brew) dino.magic = this.fumes.rise('magic', at, dino.magic, seconds);
      if (enemy.warmed > 0) dino.healing = this.fumes.rise('health', at, dino.healing, seconds);
      dino.ground?.update(at, seconds, isDiving(world, enemy) ? 0 : 1);
      if (enemy.brew && !dino.cracked) this.crack(world, dino);
      if (enemy.held > 0 && !dino.held) this.hold(dino);
      dino.held = enemy.held > 0;
      if (!defeated && !escaped) continue;
      this.dinos.delete(id);
      this.model.remove(body.model, bar.model);
      if (dino.landing) this.model.remove(dino.landing.model);
      this.cool(dino);
      if (defeated) {
        const eater = this.eaterOf(id);
        if (eater) {
          this.effects.add(new Swallowed(eater.body, body));
          continue;
        }
        if (enemy.loot > 0) this.effects.add(spilledCoins(body.bagAt(), enemy.loot));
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
    this.bones.update(world);
    this.fumes.update(seconds);
    this.earth.update(seconds);
  }

  /** Lets the next slab of a dino fly to this tile. */
  expectSlab(id: number, tile: Vec2 | null): void {
    this.landings.set(id, [...(this.landings.get(id) ?? []), tile]);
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

  /** Lets splinters fly off the shield of a dino, if it has one and is still there. */
  strikeShield(id: number): void {
    const body = this.dinos.get(id)?.body;
    if (body?.look.shield) this.effects.add(shieldHit(body.model, body.look.shield));
  }

  /** Tiles between the end of the path and the dino closest to it, or Infinity if there is none. */
  nearestToEnd(): number {
    const furthest = Math.max(...[...this.dinos.values()].map(({ distance }) => distance));
    return pathLength(this.path) - furthest;
  }

  clear(): void {
    for (const dino of this.dinos.values()) this.cool(dino);
    this.dinos.clear();
    this.landings.clear();
    this.model.clear();
    this.fumes.clear();
    this.earth.clear();
    this.bones.clear();
  }

  /** Takes away the ground that it warmed. */
  private cool({ ground }: Dino): void {
    if (!ground) return;
    this.model.remove(ground.model);
    ground.dispose();
  }

  private add(world: WorldView, enemy: EnemyView): Dino {
    const { id } = enemy.def;
    const stats = dinoStats(world, enemy);
    const { dives, swims, digs, carries, health, warms, takesWing } = stats;
    const line = takesWing && shortcutOf(world.level.map, stats);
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
      landing: line && takesWing ? new Landing(line, takesWing) : null,
      bar: new HealthBar(body.look.healthBar, this.facing),
      dripper: new Dripper(),
      wader: new Wader(wading, body.scale),
      wading,
      burrower: digs
        ? new Burrower(tunnelsOf({ path: this.path, ...this.land }), body.look.scale)
        : null,
      below: 0,
      load,
      falls: enemy.falling,
      aside: laneOf(enemy.id, body.look.halfWidth * body.scale),
      pressing: new Pressing(),
      wet: 0,
      distance: 0,
      sideWay: null,
      further: 0,
      placedAt: 0,
      slid: 0,
      health,
      sinceHit: Number.POSITIVE_INFINITY,
      sincePlate: Number.POSITIVE_INFINITY,
      held: false,
      fumes: 0,
      flames: 0,
      magic: 0,
      healing: 0,
      ground: warms ? new WarmGround(warms.radius) : null,
      charge: 0,
      honk: 0,
      stance: 0,
      foot: 0,
      stomping: false,
      roars: 'no',
      devours: false,
      prey: { x: 0, y: 0 },
      crouch: 0,
      loot: 0,
      pecks: 0,
      foodAside: 0,
      size: 1,
      cracked: false,
    };
    this.dinos.set(enemy.id, dino);
    this.model.add(dino.body.model, dino.bar.model);
    if (dino.landing) this.model.add(dino.landing.model);
    if (dino.ground) this.model.add(dino.ground.model);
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

  /** Keeps one that huddles close to the others. */
  private press(world: WorldView, dino: Dino, seconds: number): void {
    const { enemy, body, pressing } = dino;
    const halfWidth = body.look.halfWidth * body.scale;
    const alone = laneOf(enemy.id, halfWidth);
    pressing.update(world, enemy, alone, widestLane(halfWidth), seconds);
    pressing.shed(enemy, body.model.position, this.effects);
    dino.aside = alone + pressing.across;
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

  /** Lets it turn and swing its tail at a tower. */
  private swingClub(world: WorldView, dino: Dino, blend: number): void {
    const { enemy, body, distance } = dino;
    const { club } = dinoStats(world, enemy);
    if (!club) return;
    const since = club.standsSeconds - (enemy.swinging + 1 - blend) * STEP_SECONDS;
    const tower = world.towers.find(({ id }) => id === enemy.clubbed);
    const stance = enemy.swinging > 0 && tower ? stanceAt(since, club) : 0;
    if (stance === 0 && dino.stance === 0) return;
    dino.stance = stance;
    body.swing(stance);
    const { model } = body;
    const turned =
      tower && stance > 0 ? swingTail(model, -model.rotation.y, tower.tile, since, club) : 0;
    // Its feet step as it turns.
    body.walk(distance + TURN_STEPS * turned);
  }

  /** Lets it turn to the towers, draw breath and roar, and shows on the ground how far that reaches. */
  private roar(world: WorldView, dino: Dino, blend: number): void {
    const { enemy, body, distance } = dino;
    const { terrifies } = dinoStats(world, enemy);
    if (!terrifies || (enemy.roaring === 0 && dino.roars === 'no')) return;
    const { standsSeconds, warnsSeconds } = terrifies;
    const passed = () => standsSeconds - enemy.roaring * STEP_SECONDS;
    const way = { from: placeOf(world, enemy), heading: enemy.roarsTo };
    const before = dino.roars;
    dino.roars = enemy.roaring === 0 ? 'no' : passed() < warnsSeconds - ROUNDING ? 'soon' : 'now';
    if (dino.roars === 'soon' && before !== 'soon') {
      const shareLeft = () =>
        dino.roars === 'soon' && this.dinos.has(enemy.id) ? 1 - passed() / warnsSeconds : null;
      this.effects.add(new RoarShadow(way, terrifies, shareLeft));
    } else if (dino.roars === 'now' && before === 'soon') {
      this.effects.add(new RoarWaves(way, terrifies));
    }
    const since = passed() - (1 - blend) * STEP_SECONDS;
    const { turned, breath, roar } = roarAt(dino.roars === 'no' ? 0 : since, terrifies);
    const { model } = body;
    const turn = turnTowards(-model.rotation.y, enemy.roarsTo, turned);
    model.rotation.y -= turn;
    // His whole body shakes with it.
    model.position.y += roar * SHAKES * Math.sin(since * 70);
    body.roar(breath, roar);
    body.walk(distance + TURN_STEPS * turn);
  }

  /** The one that has just swallowed the dino with this id, or undefined if it fell in another way. */
  private eaterOf(id: number): Dino | undefined {
    return [...this.dinos.values()].find(({ enemy }) => enemy.devouring > 0 && enemy.prey === id);
  }

  /** Lets it turn to its prey, lunge at it, and throw back its head to swallow. */
  private devour(world: WorldView, dino: Dino, blend: number): void {
    const { enemy, body, distance } = dino;
    const { devours } = dinoStats(world, enemy);
    if (!devours || (enemy.devouring === 0 && !dino.devours)) return;
    dino.devours = enemy.devouring > 0;
    const prey = world.enemies.find(({ id }) => id === enemy.prey);
    if (prey) dino.prey = placeOf(world, prey);
    const since = devours.standsSeconds - (enemy.devouring + 1 - blend) * STEP_SECONDS;
    const { turned, lunge, gulp } = devourAt(dino.devours ? since : 0, devours);
    const { model } = body;
    const to = Math.atan2(dino.prey.y - model.position.z, dino.prey.x - model.position.x);
    const turn = turnTowards(-model.rotation.y, to, turned);
    model.rotation.y -= turn;
    lungeAt(body, dino.prey, lunge);
    body.devour(lunge, gulp);
    body.walk(distance + TURN_STEPS * turn);
  }

  /** Lets it raise its claws and drag them through the ground. */
  private rake(world: WorldView, dino: Dino, blend: number): void {
    const { enemy, body, distance } = dino;
    const { claws } = dinoStats(world, enemy);
    if (!claws || (enemy.raking === 0 && dino.stance === 0)) return;
    const since = claws.standsSeconds - (enemy.raking + 1 - blend) * STEP_SECONDS;
    const { raised, down } = enemy.raking > 0 ? rakeAt(since, claws) : { raised: 0, down: 0 };
    dino.stance = raised;
    body.rake(raised, down);
    body.walk(distance);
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

  /** Lets it lift a foot, with a shadow as large as what it will reach, and stamp. */
  private stomp(world: WorldView, dino: Dino, blend: number): void {
    const { enemy, body } = dino;
    const { stomps } = dinoStats(world, enemy);
    if (!stomps) return;
    const { raisesSeconds, radius } = stomps;
    const { position } = body.model;
    const stomping = enemy.stomping > 0;
    if (stomping && !dino.stomping) {
      const shareLeft = () =>
        enemy.stomping > 0 && this.dinos.has(enemy.id)
          ? (enemy.stomping * STEP_SECONDS) / raisesSeconds
          : null;
      this.effects.add(new StompShadow(position, radius, shareLeft));
    } else if (!stomping && dino.stomping) {
      for (const effect of stompEffects(position, radius)) this.effects.add(effect);
    }
    dino.stomping = stomping;
    const since = raisesSeconds - (enemy.stomping + 1 - blend) * STEP_SECONDS;
    const foot = stomping ? footAt(since, raisesSeconds) : 0;
    if (foot === dino.foot) return;
    dino.foot = foot;
    body.stomp(foot);
    body.walk(dino.distance);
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

  /** Lets coins fly into its bag from the tower where it has just stolen. */
  private steal(world: WorldView, dino: Dino): void {
    const { enemy, body } = dino;
    if (enemy.loot === dino.loot) return;
    dino.loot = enemy.loot;
    body.fillBag(Math.min(1, enemy.loot / FULL_BAG));
    const tower = world.towers.find(({ id }) => id === enemy.robbed.at(-1));
    if (!tower) return;
    const bag = () => (this.dinos.get(enemy.id) === dino ? body.bagAt() : null);
    this.effects.add(new StolenCoins(tower.tile, bag));
  }

  /** Lets it peck at bones, and grow with each meal. */
  private eat(world: WorldView, dino: Dino, seconds: number): void {
    const { enemy, body } = dino;
    const { scavenges } = dinoStats(world, enemy);
    if (!scavenges) return;
    const left = enemy.eating * STEP_SECONDS;
    const pecks = left > 0 ? peckAt(scavenges.eatsSeconds - left, left) : 0;
    if (pecks !== dino.pecks) {
      const food = world.bones.find(({ eater }) => eater === enemy.id);
      if (food) dino.foodAside = bonesAside(food, this.looks);
      dino.pecks = pecks;
      body.eat(pecks);
    }
    const size = sizeOf(world, enemy);
    if (size === dino.size) return;
    dino.size = Math.min(size, dino.size + ((size - 1) / enemy.meals) * (seconds / GROWS));
    body.grow(dino.size);
  }

  /** Lets the plates or slabs fall that hits have knocked off, and tells whether there were any. */
  private losePlates(world: WorldView, { enemy, body }: Dino): boolean {
    const { sheds } = dinoStats(world, enemy);
    const left = sheds ? slabsLeft(world, enemy) : enemy.plates;
    const { quaternion } = body.model;
    const lost = body.keepPlates(left);
    lost.forEach((plate, i) => {
      const side = (left + i) % 2 === 0 ? 1 : -1;
      const tile = this.landings.get(enemy.id)?.shift();
      const to = tile ? new Vector3(tile.x, 0.2, tile.y) : besideDino(plate, quaternion, side);
      this.effects.add(
        sheds ? new FallingSlab(plate, to, Boolean(tile)) : new LoosePlate(plate, quaternion, side),
      );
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
    const { look, scale } = body;
    const isHeld = () => enemy.held > 0 && this.dinos.has(enemy.id);
    this.effects.add(new TarHands(body.model.position, look.halfWidth * scale, isHeld));
  }

  private place(world: WorldView, dino: Dino, blend: number): void {
    const { enemy, body, dripper, wader, pecks, foodAside, distance, sideWay } = dino;
    // It leans over to its food, and turns to it.
    const beside = pecks * (foodAside - dino.aside);
    const aside = dino.aside + 0.5 * beside;
    const { path, land } = this;
    const point = sideWay
      ? roadSpot(sideWay.path, walkedOn(sideWay, distance), aside)
      : waySpot({ path, ...land }, dinoStats(world, enemy), distance, aside);
    const drips = coatOf(enemy) === 'tar';
    body.model.position.set(point.x, 0, point.y);
    body.model.rotation.set(0, -point.heading - Math.atan2(0.5 * beside, FOOD_AHEAD), 0);
    if (land.river?.ice && tilesFromRiver(land, { x: point.x, y: point.y }) < 0)
      dino.slid += SLIDES * (distance - dino.placedAt);
    dino.placedAt = distance;
    dino.landing?.update(body, distance);
    body.walk(dino.further + (sideWay ? walkedOn(sideWay, distance) : distance) - dino.slid);
    if (isInAir(world, enemy)) {
      this.fall(dino, blend);
      return;
    }
    dripper.update(body.model, distance, drips, this.effects);
    const { look, scale } = body;
    const wet = wader.update(
      body.model,
      this.fromWater,
      distance,
      look.halfWidth * scale,
      this.effects,
    );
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
