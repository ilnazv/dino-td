import { Color, Group, type Mesh, MeshBasicMaterial, PointLight } from 'three';
import { DinoModel } from '../../dino';
import { mix, rand } from '../../noise';
import { Person } from '../../person';
import { flames, flicker, hearth } from '../../themes/pass/warmth';
import { Kit, once } from '../../towers/kit';
import { place } from '../cast';
import { Dust, snowy } from '../dust';
import { type RoadPoint, STORM } from '../filmSet';
import { tallShape } from '../shape';
import { between } from '../shot';
import { VioletEyes } from '../violetEyes';

/** Where the one who looks starts, and stops, both on the ground. The tracks lead on from there to the fire. */
export const [START, STOP]: readonly [RoadPoint, RoadPoint] = [
  [-2.6, 0, 1.2],
  [-5.9, 0, 2.3],
];
export const FIRE: RoadPoint = [-8.15, 0, 3.05];
/** The way that they look, to the right from the direction of the road. */
export const AHEAD = Math.atan2(FIRE[2] - STOP[2], FIRE[0] - STOP[0]);
/** Where something stands, further on in the dark. */
export const FAR: RoadPoint = [FIRE[0] + 4.6 * Math.cos(AHEAD), 0, FIRE[2] + 4.6 * Math.sin(AHEAD)];

/** Around the fire: how far each is turned away from the one who looks, in degrees, and tiles from the fire. */
const SEATS = [
  [62, 0.8],
  [118, 0.86],
  [172, 0.82],
  [-128, 0.84],
  [-70, 0.8],
] as const;
/** The seat of one of them, and the way from there to the fire. */
export function seatOf(i: number): { at: RoadPoint; turn: number } {
  const [degrees, away] = SEATS[i] ?? SEATS[0];
  const turn = AHEAD + Math.PI + (degrees * Math.PI) / 180;
  const at: RoadPoint = [FIRE[0] + Math.cos(turn) * away, 0, FIRE[2] + Math.sin(turn) * away];
  return { at, turn: turn + Math.PI };
}

const DARK = new Color(0x1a2840);
const LIGHT = 0xff9a4a;
const PRINTS = 34;

/** The marks of small feet with three toes, in three rows that wind towards the fire. */
const createTracks = once(() => {
  const kit = new Kit();
  const [cos, sin] = [Math.cos(AHEAD), Math.sin(AHEAD)];
  for (const [row, aside] of [-0.34, 0.02, 0.3].entries())
    for (let i = 0; i < PRINTS; i++) {
      const [x, , z] = between(START, FIRE, 0.08 + (0.78 * (i + row * 0.3)) / PRINTS);
      const out = aside + 0.12 * Math.sin(i * 0.4 + row * 2) + (i % 2 ? 0.05 : -0.05);
      const [px, pz] = [x - sin * out, z + cos * out];
      const turned = AHEAD + 0.25 * (rand(i, row, 71) - 0.5);
      for (const toe of [-0.5, 0, 0.5]) {
        const [dx, dz] = [Math.cos(turned + toe) * 0.09, Math.sin(turned + toe) * 0.09];
        kit.log([px, 0.002, pz], [px + dx, 0.002, pz + dz], 0.016, 0x8fa8cf);
      }
    }
  return kit;
});
const createTorch = once(() =>
  new Kit()
    .log([0, -0.42, 0], [0, 0.05, 0], 0.026, 0x6b4a34)
    .log([0, -0.02, 0], [0, 0.09, 0], 0.045, 0x3a281c),
);
const createArm = once(() =>
  new Kit().bend(
    [
      [0, 0, 0],
      [0, 0.34, 0.3],
      [0, 0.86, 0.42],
      [0, 1.18, 0.34],
    ],
    (t) => 0.1 - 0.06 * t,
    0,
    6,
  ),
);

/** Everybody in the pass's intro. */
export class Seekers {
  /** Two of those who follow the tracks. The film sees all of it through the eyes of one more. */
  readonly people = [1.08, 1.16].map((size) => new Person(size));
  readonly small = SEATS.map(() => new DinoModel('sinosauropteryx', 'Puffball'));
  readonly eyes = this.small.map(({ model }) => new VioletEyes(model));
  readonly snow = new Dust(snowy);
  private readonly tracks = createTracks();
  private readonly torch = burning(createTorch(), 0.2, 0.07);
  private readonly fire = burning(hearth(), 0.85, 0.06);
  /** Only a dark outline in the snow. */
  private readonly dark = new MeshBasicMaterial({ fog: false });
  readonly shape = new Group();
  private readonly models = [
    ...[...this.people, ...this.small].map(({ model }) => model),
    this.snow.model,
    this.tracks,
    this.torch.model,
    this.fire.model,
    this.shape,
  ];

  constructor(road: Group) {
    const arms = [createArm(), createArm()];
    arms[1]?.scale.setZ(-1);
    for (const arm of arms) arm.position.set(0.03, 0.98, 0);
    const parts = [once(tallShape)(), ...arms];
    for (const part of parts) {
      part.material = this.dark;
      part.castShadow = false;
    }
    this.shape.add(...parts);
    this.shape.position.set(...FAR);
    this.shape.rotation.y = -AHEAD + Math.PI;
    this.shape.scale.setScalar(1.65);
    this.fire.model.position.set(...FIRE);
    road.add(...this.models);
    this.hide();
  }

  hide(): void {
    for (const model of this.models) model.visible = false;
    for (const eyes of this.eyes) eyes.shine(0);
    // Hidden lights would still count as lights of the scene, and one more or less makes the graphics card start over.
    for (const { light } of [this.torch, this.fire]) light.intensity = 0;
  }

  /** The storm around the eyes of the one who looks. */
  blow(seconds: number, eye: RoadPoint): void {
    this.snow.model.visible = true;
    this.snow.show(seconds, eye);
  }

  /** Time is relative to the close-up so that the same shiver carries across the cut. */
  warmUp(seconds: number, called = 0): void {
    this.small.forEach((dino, i) => {
      const { at, turn } = seatOf(i);
      place(dino, at, turn);
      const shiver = Math.sin(seconds * 26 + i * 2) * 0.012 * (1 - called);
      const breath = Math.sin(seconds * 2.2 + i) * 0.02;
      const nod = Math.sin(seconds * 0.9 + i * 1.7) * 0.12;
      dino.pose({
        // Down on the ground, close to the warmth.
        y: mix(-0.3, -0.04, called) + breath,
        roll: shiver,
        neck: mix(-0.15 + nod, 0.35, called),
        head: mix(-0.1, 0.1, called),
        neckYaw: called * headTurn(at, turn),
        tail: (k) => [0.25 + 0.05 * Math.sin(seconds + i + k), 0.05],
      });
      dino.stand();
    });
  }

  /** Lets the fire burn, from 0 for not at all to 1, with the tracks that lead to it. */
  burn(seconds: number, share: number): void {
    this.tracks.visible = true;
    glow(this.fire, seconds, share, 9);
  }

  hold(seconds: number, at: RoadPoint): void {
    place(this.torch, at);
    this.torch.model.rotation.z = 0.12;
    glow(this.torch, seconds + 3, 1, 2.6);
  }

  /** Shows something in the snow, from 0 for nothing to 1. */
  loom(share: number): void {
    this.shape.visible = share > 0;
    // Not see-through, or its parts would show inside of each other.
    this.dark.color.copy(STORM.haze).lerp(DARK, 0.8 * share);
  }
}

interface Burning {
  readonly model: Group;
  readonly flame: Mesh;
  readonly light: PointLight;
}

/** Something with a flame on it that lights what is around it. */
function burning(what: Mesh, size: number, up: number): Burning {
  const [flame, light] = [flames(), new PointLight(LIGHT, 0, 7, 1.4)];
  const holder = new Group().add(flame);
  holder.scale.setScalar(size);
  holder.position.y = up;
  light.position.y = up + 0.55;
  return { model: new Group().add(what, holder, light), flame, light };
}

function glow({ model, flame, light }: Burning, seconds: number, share: number, power: number) {
  model.visible = true;
  flicker(flame, seconds);
  flame.scale.multiplyScalar(Math.max(0.001, share));
  light.intensity = power * share * (1 + 0.12 * Math.sin(seconds * 11) * Math.sin(seconds * 7.3));
}

/** How far one at this place has to turn its head to look at what calls it. */
function headTurn([x, , z]: RoadPoint, turn: number): number {
  const away = turn - Math.atan2(FAR[2] - z, FAR[0] - x);
  return 0.9 * Math.max(-1.3, Math.min(1.3, Math.atan2(Math.sin(away), Math.cos(away))));
}
