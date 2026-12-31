import {
  CanvasTexture,
  CircleGeometry,
  Color,
  Group,
  InstancedMesh,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  PlaneGeometry,
  SRGBColorSpace,
  Vector3,
} from 'three';
import { isOut, type Lit, lightsOn, type Planned, roadInRange } from '../sim/light';
import { canWake } from '../sim/mushrooms';
import type { DarkDef, MapDef, Vec2 } from '../sim/types';
import type { WorldView } from '../sim/worldView';
import { Fireflies } from './fireflies';
import { Fumes } from './fumes';
import { createLamp, createLight } from './lights';

/** Tiles around the map over which the dark fades out. */
const MARGIN = 3.5;
const PIXELS_PER_TILE = 40;
/** It lies as high as grass, so that this is dark as well. */
const HEIGHT = 0.12;
const DARK = 'rgba(9, 8, 40, 0.52)';
/** The edge of lit ground, and what the light adds to it. */
const EDGE = 'rgba(255, 214, 140, 0.7)';
const EDGE_WIDTH = 0.05;
/** From the middle of a tower to its lamp, which stands to the right of it on the screen. */
const LAMP_ASIDE = { x: 0.44, z: -0.28 } as const;
const WARM = 'rgba(255, 190, 96, 0.1)';
const COLD = 'rgba(120, 220, 255, 0.14)';

/** Above the dark. */
const DOTS_HEIGHT = 0.14;
const MOST_DOTS = 200;
const dotPaint = new MeshBasicMaterial();
const BRIGHT = new Color(0xffe58a);
const DIM = new Color(0x7a86c8);

/** The dark on a map, with a clear edge around everything that is lit, and what gives light there. */
export class Darkness {
  readonly model = new Group();
  private readonly context: CanvasRenderingContext2D | null;
  /** The dark without any light. Its soft edge takes long to paint, and lights that move need it in every frame. */
  private readonly unlit: HTMLCanvasElement;
  private readonly texture: CanvasTexture;
  private readonly fires = new Fumes();
  private readonly fireflies: Fireflies;
  private readonly crystals: { at: Vec2; color: Color }[] = [];
  private readonly fireplaces: { readonly at: Vector3; due: number }[];
  /** Where on the road a tower would work, and where not. */
  private readonly dots: InstancedMesh;
  /** One beside each tower. */
  private readonly lamps = new Group();
  // An empty string is the first frame of a dark map without any lights.
  private painted: string | null = null;
  private posts = '';

  constructor(map: MapDef, dark: DarkDef) {
    const [width, height] = [map.width + 2 * MARGIN, map.height + 2 * MARGIN];
    const canvas = document.createElement('canvas');
    canvas.width = width * PIXELS_PER_TILE;
    canvas.height = height * PIXELS_PER_TILE;
    this.context = canvas.getContext('2d');
    this.texture = new CanvasTexture(canvas);
    this.unlit = paintUnlit(map, canvas);
    this.texture.colorSpace = SRGBColorSpace;
    const cover = new Mesh(
      new PlaneGeometry(width, height).rotateX(-Math.PI / 2),
      new MeshBasicMaterial({ map: this.texture, transparent: true, depthWrite: false }),
    );
    // The camera looks along (-1, -1, -1), so from there it lies exactly over the ground that it belongs to.
    cover.position.set((map.width - 1) / 2 + HEIGHT, HEIGHT, (map.height - 1) / 2 + HEIGHT);
    // Below the markers for tiles and ranges, which must show in the dark.
    cover.renderOrder = -1;
    this.fireflies = new Fireflies(dark);
    this.model.add(cover, this.fires.model, this.lamps, this.fireflies.model);
    for (const { kind, at } of dark.lights) {
      // `Mushrooms` and `Fireflies` draw those.
      if (kind === 'mushroom' || kind === 'fireflies') continue;
      const light = createLight(kind);
      if (light instanceof Mesh) this.crystals.push({ at, color: light.material.color });
      light.position.set(at.x, 0, at.y);
      this.model.add(light);
    }
    this.fireplaces = dark.lights
      .filter(({ kind }) => kind === 'campfire')
      .map(({ at }) => ({ at: new Vector3(at.x, 0, at.y), due: 0 }));
    const dot = new CircleGeometry(1, 12).rotateX(-Math.PI / 2);
    this.dots = new InstancedMesh(dot, dotPaint, MOST_DOTS);
    this.dots.frustumCulled = false;
    this.model.add(this.dots);
  }

  /**
   * `planned` is a tower about to be built, whose light shows already, as does that of the mushroom on `hovered` if the player
   * can wake it. `shown` is the tower for which the road shows where it works.
   */
  update(
    world: WorldView,
    seconds: number,
    planned: Planned | null,
    shown: Planned | null,
    hovered: Vec2 | null,
  ): void {
    for (const fire of this.fireplaces)
      fire.due = this.fires.rise('fire', fire.at, fire.due, seconds);
    this.fires.update(seconds);
    this.fireflies.update(world, seconds);
    this.markRoad(world, shown);
    const towers = planned ? [...world.towers, planned] : world.towers;
    const lights: Lit[] = lightsOn(world, towers);
    if (hovered && !isOut(world, hovered) && canWake(world, hovered)) {
      const isHere = ({ at }: Lit) => at.x === hovered.x && at.y === hovered.y;
      lights.push(...(world.level.map.dark?.lights.filter(isHere) ?? []));
    }
    const wanted = lights.map(({ kind, at, radius }) => `${kind},${at.x},${at.y},${radius}`).join();
    if (wanted !== this.painted) {
      this.painted = wanted;
      this.paint(lights);
    }
    for (const { at, color } of this.crystals) color.setScalar(isOut(world, at) ? 0.1 : 1);
    const posts = towers.map(({ tile }) => `${tile.x},${tile.y},${isOut(world, tile)}`).join();
    if (posts === this.posts) return;
    this.posts = posts;
    this.lamps.clear();
    for (const { tile: at } of towers) {
      const lamp = createLamp(!isOut(world, at));
      lamp.position.set(at.x + LAMP_ASIDE.x, 0, at.y + LAMP_ASIDE.z);
      this.lamps.add(lamp);
    }
  }

  private markRoad(world: WorldView, shown: Planned | null): void {
    const spots = shown ? roadInRange(world, shown).slice(0, MOST_DOTS) : [];
    this.dots.count = spots.length;
    if (spots.length === 0) return;
    const place = new Matrix4();
    for (const [i, { at, works }] of spots.entries()) {
      const size = works ? 0.085 : 0.055;
      this.dots.setMatrixAt(i, place.makeScale(size, 1, size).setPosition(at.x, DOTS_HEIGHT, at.y));
      this.dots.setColorAt(i, works ? BRIGHT : DIM);
    }
    this.dots.instanceMatrix.needsUpdate = true;
    if (this.dots.instanceColor) this.dots.instanceColor.needsUpdate = true;
  }

  private paint(lights: readonly Lit[]): void {
    const { context } = this;
    if (!context) return;
    const { width, height } = context.canvas;
    context.setTransform(1, 0, 0, 1, 0, 0);
    context.clearRect(0, 0, width, height);
    context.drawImage(this.unlit, 0, 0);
    toTiles(context);

    const circles = (grow: number, color: string, some = lights) => {
      context.fillStyle = color;
      context.beginPath();
      for (const { at, radius } of some) {
        context.moveTo(at.x + radius + grow, at.y);
        context.arc(at.x, at.y, radius + grow, 0, 2 * Math.PI);
      }
      context.fill();
    };
    // One edge around all that touch each other.
    circles(0, EDGE);
    context.globalCompositeOperation = 'destination-out';
    circles(-EDGE_WIDTH, '#000');
    context.globalCompositeOperation = 'source-over';
    const isCold = ({ kind }: Lit) => kind === 'crystal' || kind === 'glow' || kind === 'mushroom';
    circles(-EDGE_WIDTH, COLD, lights.filter(isCold));
    circles(
      -EDGE_WIDTH,
      WARM,
      lights.filter((light) => !isCold(light)),
    );
    this.texture.needsUpdate = true;
  }
}

/** From then on it paints in tiles, from the middle of the first one. */
function toTiles(context: CanvasRenderingContext2D): void {
  const middle = (MARGIN + 0.5) * PIXELS_PER_TILE;
  context.setTransform(PIXELS_PER_TILE, 0, 0, PIXELS_PER_TILE, middle, middle);
}

/** Dark all over the map, and soft towards the outside. */
function paintUnlit(map: MapDef, { width, height }: HTMLCanvasElement): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  [canvas.width, canvas.height] = [width, height];
  const context = canvas.getContext('2d');
  if (!context) return canvas;
  toTiles(context);
  // Only the shadow of the shape is on the canvas, as the shape itself is far off.
  const away = 1000;
  context.shadowColor = DARK;
  context.shadowBlur = MARGIN * PIXELS_PER_TILE;
  context.shadowOffsetX = away * PIXELS_PER_TILE;
  context.fillStyle = '#000';
  const wide = MARGIN / 2;
  context.fillRect(-0.5 - wide - away, -0.5 - wide, map.width + 2 * wide, map.height + 2 * wide);
  return canvas;
}
