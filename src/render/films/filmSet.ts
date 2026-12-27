import {
  BackSide,
  Color,
  ConeGeometry,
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
import type { LevelDef } from '../../sim/types';
import { Effects } from '../effects';
import { mix, rand, smooth } from '../noise';
import { createAmbientLight, createSun } from '../stage';
import { floorColor } from '../themes/jungle/jungle';
import { exitOf } from '../themes/jungle/jungleLayout';
import { jungleTheme } from '../themes/jungle/theme';
import { Village } from '../themes/jungle/village';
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
const GLOW = new Color(0xfff3c8);
/** Tiles from the camera where the haze begins, and where it hides everything. */
const HAZE = { from: 5, to: 48 };
const HILLS = { count: 46, near: 34, far: 60, colors: [0x4d7a4c, 0x3f6b48] } as const;
/** Tiles around the end of the path where things cast shadows. */
const SHADOWS = 16;
/** A narrower window than this sees as far to the sides as this one, and more above and below. */
const NARROWEST = 1.3;

/** A level of the jungle for a camera near the ground, with a sky, haze, and a village that has all its sides. */
export class FilmSet {
  readonly scene = new Scene();
  readonly village: Village;
  /** Holds what plays on the road. Its x goes along the road from the end of the path, and its z to the right. */
  readonly road = new Group();
  readonly camera = new PerspectiveCamera(60, 1, 0.05, SKY.size * 1.1);
  private readonly dust = new Dust();
  private readonly curtain = createCurtain();
  private readonly sky: Object3D;
  private aspect = 1;

  constructor({ map }: LevelDef) {
    const { x, y, heading } = exitOf(map);
    this.road.position.set(x, 0, y);
    this.road.rotation.y = -heading;
    this.road.add(this.camera, this.dust.model);
    this.camera.add(this.curtain);
    this.village = new Village(map, new Effects(), true);
    this.scene.fog = new Fog(SKY.low, HAZE.from, HAZE.to);
    const sun = createSun(this.road.position, { ...map, width: SHADOWS, height: SHADOWS });
    const sunAt = new Vector3(...SUN.from).applyEuler(this.road.rotation);
    sun.position.copy(this.road.position).add(sunAt);
    sun.color.set(SUN.color);
    sun.intensity = SUN.power;
    const meadow = new Group();
    addMeadow(meadow, map);
    this.sky = createSky(new Vector3(...SUN.glow).applyEuler(this.road.rotation).normalize());
    this.scene.add(
      meadow,
      this.sky,
      createFarLand(this.road.position),
      createAmbientLight(),
      sun,
      jungleTheme.createGround(map).model,
      jungleTheme.createScenery(map),
      this.village.model,
      this.road,
    );
    this.scene.updateMatrixWorld();
  }

  /** The width of the picture for each unit of height. */
  fit(aspect: number): void {
    this.aspect = aspect;
  }

  /** Looks from one place to another. `angle` is how much it sees from top to bottom, and `roll` its tilt, in degrees and radians. */
  look(from: RoadPoint, to: RoadPoint, angle: number, roll = 0): void {
    const { camera, aspect } = this;
    const half = Math.tan((angle * Math.PI) / 360) * Math.max(1, NARROWEST / aspect);
    camera.aspect = aspect;
    camera.fov = (Math.atan(half) * 360) / Math.PI;
    camera.updateProjectionMatrix();
    camera.position.set(...from);
    camera.lookAt(this.road.localToWorld(new Vector3(...to)));
    camera.rotateZ(roll);
    camera.getWorldPosition(this.sky.position);
  }

  /** Covers the picture in a colour, from 0 for not at all to 1. */
  veil(color: number, share: number): void {
    this.curtain.visible = share > 0;
    this.curtain.material.color.set(color);
    this.curtain.material.opacity = share;
  }

  /** Lets the dust around the camera be where it is after some seconds. */
  drift(seconds: number): void {
    const { x, y, z } = this.camera.position;
    this.dust.show(seconds, [x, y, z]);
  }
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
  curtain.position.z = -0.1;
  curtain.renderOrder = 1;
  return curtain;
}

/** A sky that is pale near the ground, where the haze is, and golden around the sun. */
function createSky(sun: Vector3): Object3D {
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
  return new Mesh(shape, new MeshBasicMaterial({ vertexColors: true, side: BackSide, fog: false }));
}

/** The forest floor goes on to where hills stand in the haze. */
function createFarLand(middle: Vector3): Group {
  const floor = new Mesh(
    new PlaneGeometry(2 * SKY.size, 2 * SKY.size).rotateX(-Math.PI / 2),
    new MeshBasicMaterial({ color: floorColor }),
  );
  floor.position.y = -0.05;
  const land = new Group().add(floor);
  const paints = HILLS.colors.map((color) => new MeshBasicMaterial({ color }));
  for (let i = 0; i < HILLS.count; i++) {
    const turn = (i / HILLS.count) * 2 * Math.PI;
    const away = mix(HILLS.near, HILLS.far, rand(i, 2, 8));
    const height = mix(4, 13, rand(i, 3, 8));
    const shape = new ConeGeometry(mix(6, 13, rand(i, 4, 8)), height, 7);
    const hill = new Mesh(shape, paints[i % paints.length]);
    hill.position.set(Math.cos(turn) * away, height / 2 - 1, Math.sin(turn) * away);
    hill.rotation.y = i;
    land.add(hill);
  }
  land.position.copy(middle);
  return land;
}
