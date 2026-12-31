import {
  BackSide,
  Color,
  CylinderGeometry,
  type DirectionalLight,
  Float32BufferAttribute,
  Fog,
  Group,
  Mesh,
  MeshBasicMaterial,
  type Object3D,
  PerspectiveCamera,
  PlaneGeometry,
  Scene,
  SphereGeometry,
  Vector3,
} from 'three';
import type { LevelDef, MapDef } from '../../sim/types';
import { Effects } from '../effects';
import { mix, rand, smooth } from '../noise';
import { createAmbientLight, createSun, GAME_CAMERA_OFFSET, middleOf, viewHeight } from '../stage';
import { themeLook } from '../themes';
import { exitOf } from '../themes/jungle/jungleLayout';
import { Village } from '../themes/jungle/village';
import type { Ground, Hills } from '../themes/look';
import { Dust } from './dust';
import { addMeadow } from './meadow';

/** A place seen from the end of the path: tiles along the road, up, and to its right. */
export type RoadPoint = readonly [along: number, up: number, aside: number];

const SKY = {
  top: new Color(0x4fb4e0),
  middle: new Color(0xc4ebe6),
  low: new Color(0xffe2ae),
  size: 200,
};
/** The morning sun, seen from the end of the path. It lights people from the side, and glows further ahead. */
const SUN = { from: [2.5, 6.5, -9], glow: [8, 2.6, -6], color: 0xffd596, power: 3.2 } as const;
/** What the camera sees on each side of the middle for each tile away, when it is as flat as the game's. */
const FLAT = 0.0005;
/** Tiles in front of and behind the middle of the map that have anything to show. */
const DEEP = 70;
const GLOW = new Color(0xfff3c8);
const AMBIENT = createAmbientLight().intensity;
/** Tiles from the camera where the haze begins, and where it hides everything. */
const HAZE = { from: 5, to: 48 };
const DUSTY = { from: 2, to: 25 };
/** A dark storm: the colour of its haze, of its light, and how much is left of the light of the sun and the sky. */
export const STORM = {
  haze: new Color(0x54677f),
  light: new Color(0x8fb4e8),
  sun: 0.3,
  sky: 0.42,
} as const;
/** What turns the sky at the horizon into that haze. */
const STORM_SKY = new Color(
  STORM.haze.r / SKY.low.r,
  STORM.haze.g / SKY.low.g,
  STORM.haze.b / SKY.low.b,
);
const HILLS = { count: 46, near: 34, far: 60 } as const;
/** Tiles around the end of the path where things cast shadows. */
const SHADOWS = 16;
/** A narrower window than this sees as far to the sides as this one, and more above and below. */
const NARROWEST = 1.3;

/** A level for a camera near the ground, with a sky, haze, and a village that has all its sides. */
export class FilmSet {
  readonly scene = new Scene();
  readonly map: MapDef;
  private readonly village: Village;
  private readonly ground: Ground;
  private readonly land = new Group();
  /** Holds what plays on the road. Its x goes along the road from the end of the path, and its z to the right. */
  readonly road = new Group();
  readonly camera = new PerspectiveCamera(60, 1, 0.05, SKY.size * 1.1);
  private readonly dust = new Dust();
  private readonly curtain = createCurtain();
  private readonly sky: ReturnType<typeof createSky>;
  private readonly ambient = createAmbientLight();
  /** What only shows near the ground, or far away. */
  private readonly meadow = new Group();
  private readonly far: Object3D;
  /** The objects of the level. The game leaves out sides of them, so they only show from above. */
  private readonly objects = new Group();
  private readonly haze = new Fog(SKY.low.clone(), HAZE.from, HAZE.to);
  private readonly sun: DirectionalLight;
  /** The game's own sun, which the morning turns into. */
  private readonly noon: DirectionalLight;
  private readonly morning: DirectionalLight;
  private readonly background: Color;
  private aspect = 1;

  constructor({ map, theme }: LevelDef) {
    const look = themeLook(theme);
    this.map = map;
    const { x, y, heading } = exitOf(map);
    this.road.position.set(x, 0, y);
    this.road.rotation.y = -heading;
    this.road.add(this.camera, this.dust.model);
    this.camera.add(this.curtain);
    this.village = new Village(map, new Effects(), true);
    this.scene.fog = this.haze;
    this.background = look.background;
    this.morning = createSun(this.road.position, { ...map, width: SHADOWS, height: SHADOWS });
    const sunAt = new Vector3(...SUN.from).applyEuler(this.road.rotation);
    this.morning.position.copy(this.road.position).add(sunAt);
    this.morning.color.set(SUN.color);
    this.morning.intensity = SUN.power;
    this.noon = createSun(middleOf(map), map);
    this.sun = createSun(middleOf(map), map);
    addMeadow(this.meadow, map, look.nearGround?.tufts);
    for (const { def, tile } of map.obstacles ?? []) {
      const object = look.createObstacle(def, 1);
      object.position.set(tile.x + (def.width - 1) / 2, 0, tile.y + (def.depth - 1) / 2);
      this.objects.add(object);
    }
    this.sky = createSky(new Vector3(...SUN.glow).applyEuler(this.road.rotation).normalize());
    this.far = createFarLand(this.road.position, look.background, look.nearGround?.hills);
    this.ground = look.createGround(map);
    this.land.add(this.meadow, this.ground.model, look.createScenery(map, true));
    this.scene.add(
      this.land,
      this.sky,
      this.far,
      this.objects,
      this.ambient,
      this.sun,
      this.village.model,
      this.road,
    );
    this.shine(0, false);
    this.scene.updateMatrixWorld();
  }

  /** Returns a switch between the setting of a memory and the land of this level. */
  flashback(theme = 'jungle'): (remember: boolean) => void {
    const look = themeLook(theme);
    const past = new Group().add(
      look.createGround(this.map).model,
      look.createScenery(this.map, true),
    );
    addMeadow(past, this.map, look.nearGround?.tufts);
    past.visible = false;
    this.scene.add(past);
    return (remember) => {
      this.land.visible = !remember;
      past.visible = remember;
    };
  }

  /** The width of the picture for each unit of height. */
  fit(aspect: number): void {
    this.aspect = aspect;
  }

  /**
   * Looks from one place to another. `angle` is how much it sees from top to bottom, and `roll` its tilt, in degrees and radians.
   * `dusty` is for thicker haze, from 0 for the usual one to 1, and
   * more than that in a storm.
   */
  look(from: RoadPoint, to: RoadPoint, angle: number, roll = 0, dusty = 0): void {
    const { camera } = this;
    this.setLens(this.slopeOf(angle), 0.05, SKY.size * 1.1);
    camera.position.set(...from);
    camera.lookAt(this.road.localToWorld(new Vector3(...to)));
    camera.rotateZ(roll);
    camera.getWorldPosition(this.sky.position);
    this.haze.near = mix(HAZE.from, DUSTY.from, dusty);
    this.haze.far = mix(HAZE.to, DUSTY.to, dusty);
    this.shine(0, false);
  }

  /**
   * Flies from what `look` shows to what the game shows, by a share. In the end the camera is so far away, and
   * sees so little, that nothing looks smaller further back, as in the game.
   */
  fly(from: RoadPoint, to: RoadPoint, angle: number, share: number): void {
    const { camera, road, haze } = this;
    const [start, aim] = [from, to].map((point) => road.localToWorld(new Vector3(...point))) as [
      Vector3,
      Vector3,
    ];
    const near = start.distanceTo(aim);
    const slope = this.slopeOf(angle);
    const height = blend(2 * near * slope, viewHeight(this.map, this.aspect), share);
    const lens = blend(slope, FLAT, smooth(0.3, 1, share));
    const away = height / 2 / lens;
    // Turns the short way round while it goes up, and never tilts to a side.
    const [first, last] = [aim.clone().sub(start), GAME_CAMERA_OFFSET.clone().negate()].map(
      ({ x, y, z }) => ({ turn: Math.atan2(z, x), down: Math.atan2(-y, Math.hypot(x, z)) }),
    ) as [Heading, Heading];
    const turn = first.turn + shortest(last.turn - first.turn) * smooth(0, 0.9, share);
    const down = mix(first.down, last.down, smooth(0, 0.55, share));
    const target = aim.lerp(middleOf(this.map), share);
    const back = new Vector3(
      -Math.cos(turn) * Math.cos(down),
      Math.sin(down),
      -Math.sin(turn) * Math.cos(down),
    );
    camera.position.copy(road.worldToLocal(target.clone().addScaledVector(back, away)));
    this.setLens(lens, Math.max(0.05, away - DEEP), away + Math.max(DEEP, SKY.size * 1.1));
    camera.lookAt(target);
    camera.getWorldPosition(this.sky.position);
    haze.near = away - near + mix(HAZE.from, near + DEEP, share);
    haze.far = away - near + mix(HAZE.to, near + 4 * DEEP, share);
    this.shine(share, true);
  }

  /** The height that is seen on each side of the middle, for each tile away from the camera. */
  private slopeOf(angle: number): number {
    return Math.tan((angle * Math.PI) / 360) * Math.max(1, NARROWEST / this.aspect);
  }

  private setLens(slope: number, near: number, far: number): void {
    const { camera } = this;
    camera.aspect = this.aspect;
    camera.fov = (Math.atan(slope) * 360) / Math.PI;
    [camera.near, camera.far] = [near, far];
    camera.updateProjectionMatrix();
    // It stays right behind the near side of what the camera sees.
    this.curtain.position.z = -near * 1.5;
    this.curtain.scale.setScalar(near * 2 * slope * Math.max(1, this.aspect));
  }

  /** Goes from the morning to the light of the game, and takes away what does not belong to a level. */
  private shine(share: number, above: boolean): void {
    const { sun, morning, noon, meadow } = this;
    sun.position.copy(morning.position).lerp(noon.position, share);
    sun.target.position.copy(morning.target.position).lerp(noon.target.position, share);
    sun.target.updateMatrixWorld();
    sun.color.copy(morning.color).lerp(noon.color, share);
    sun.intensity = mix(morning.intensity, noon.intensity, share);
    // Shadows on the whole map are needed only from above.
    const { left, right, top, bottom } = (above ? noon : morning).shadow.camera;
    Object.assign(sun.shadow.camera, { left, right, top, bottom });
    sun.shadow.camera.updateProjectionMatrix();
    meadow.scale.y = 1 - 0.99 * share;
    meadow.visible = this.far.visible = share < 1;
    this.sky.visible = share < 1;
    this.objects.visible = above;
    this.dust.model.visible = !above;
    this.gloom(0);
  }

  /** Lets a storm darken what `look` or `fly` just showed, by a share. They always begin without one. */
  gloom(share: number): void {
    const { sun, ambient, sky, haze } = this;
    haze.color.copy(SKY.low).lerp(STORM.haze, share);
    // Near the ground the sky has the colour of the haze.
    sky.material.color.set(0xffffff).lerp(STORM_SKY, share);
    // In the middle of the storm there is nothing else.
    sky.visible &&= share < 1;
    this.scene.background = share < 1 ? this.background : haze.color;
    sun.color.lerp(STORM.light, share);
    sun.intensity *= mix(1, STORM.sun, share);
    ambient.intensity = AMBIENT * mix(1, STORM.sky, share);
    if (share > 0) this.dust.model.visible = false;
  }

  /** Covers the picture in a colour, from 0 for not at all to 1. */
  veil(color: number, share: number): void {
    this.curtain.visible = share > 0;
    this.curtain.material.color.set(color);
    this.curtain.material.opacity = share;
  }

  /** Lets some time pass for the water, and for the village unless everybody there stands still. */
  live(seconds: number, moves: boolean): void {
    this.ground.update(seconds, 0);
    this.village.update(moves ? seconds : 0, Number.POSITIVE_INFINITY);
  }

  /** Lets the dust around the camera be where it is after some seconds. */
  drift(seconds: number): void {
    const { x, y, z } = this.camera.position;
    this.dust.show(seconds, [x, y, z]);
  }
}

/** Radians to the right of the scene's x, and downwards. */
interface Heading {
  readonly turn: number;
  readonly down: number;
}

/** Grows by the same factor for each bit of the way. */
function blend(a: number, b: number, share: number): number {
  return a * (b / a) ** share;
}

/** The same turn, but at most half a circle. */
function shortest(turn: number): number {
  return Math.atan2(Math.sin(turn), Math.cos(turn));
}

/** Hangs right in front of the camera, over everything else. */
function createCurtain(): Mesh<PlaneGeometry, MeshBasicMaterial> {
  const cloth = new MeshBasicMaterial({
    transparent: true,
    depthTest: false,
    depthWrite: false,
    fog: false,
  });
  const curtain = new Mesh(new PlaneGeometry(2, 2), cloth);
  curtain.renderOrder = 1;
  return curtain;
}

/** A sky that is pale near the ground, where the haze is, and golden around the sun. */
function createSky(sun: Vector3): Mesh<SphereGeometry, MeshBasicMaterial> {
  const shape = new SphereGeometry(SKY.size, 48, 48);
  const at = shape.getAttribute('position');
  const colors: number[] = [];
  for (let i = 0; i < at.count; i++) {
    const up = at.getY(i) / SKY.size;
    const color = SKY.low.clone().lerp(SKY.middle, smooth(0.02, 0.24, up));
    color.lerp(SKY.top, smooth(0.15, 0.75, up));
    const away = new Vector3().fromBufferAttribute(at, i).normalize().distanceTo(sun);
    color.lerp(GLOW, 0.85 * (1 - smooth(0.05, 0.75, away)));
    colors.push(...color.toArray());
  }
  shape.setAttribute('color', new Float32BufferAttribute(colors, 3));
  const sky = new Mesh(
    shape,
    new MeshBasicMaterial({
      vertexColors: true,
      side: BackSide,
      fog: false,
      depthTest: false,
      depthWrite: false,
    }),
  );
  // Behind everything, also when the camera is further away than its other side.
  sky.renderOrder = -1;
  return sky;
}

/** The forest floor goes on to where hills stand in the haze. */
function createFarLand(middle: Vector3, color: Color, hills?: Hills): Group {
  const floor = new Mesh(
    new PlaneGeometry(2 * SKY.size, 2 * SKY.size).rotateX(-Math.PI / 2),
    new MeshBasicMaterial({ color }),
  );
  floor.position.y = -0.05;
  const land = new Group().add(floor);
  const paints = (hills?.colors ?? []).map((color) => new MeshBasicMaterial({ color }));
  for (let i = 0; hills && i < HILLS.count; i++) {
    const turn = (i / HILLS.count) * 2 * Math.PI;
    const away = mix(HILLS.near, HILLS.far, rand(i, 2, 8));
    const height = mix(4, 13, rand(i, 3, 8));
    const foot = mix(6, 13, rand(i, 4, 8));
    const shape = new CylinderGeometry(foot * hills.top, foot, height, 7);
    const hill = new Mesh(shape, paints[i % paints.length]);
    hill.position.set(Math.cos(turn) * away, height / 2 - 1, Math.sin(turn) * away);
    hill.rotation.y = i;
    land.add(hill);
  }
  land.position.copy(middle);
  return land;
}
