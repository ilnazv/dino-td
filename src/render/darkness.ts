import {
  CanvasTexture,
  Group,
  Mesh,
  MeshBasicMaterial,
  PlaneGeometry,
  SRGBColorSpace,
  Vector3,
} from 'three';
import { type Lit, lightsOn } from '../sim/light';
import type { DarkDef, MapDef } from '../sim/types';
import type { WorldView } from '../sim/worldView';
import { Fumes } from './fumes';
import { colors, glow, Kit, once } from './towers/kit';

/** Tiles around the map over which the dark fades out. */
const MARGIN = 3.5;
const PIXELS_PER_TILE = 40;
/** It lies as high as grass, so that this is dark as well. */
const HEIGHT = 0.12;
const DARK = 'rgba(9, 8, 40, 0.58)';
/** The edge of lit ground, and what the light adds to it. */
const EDGE = 'rgba(255, 214, 140, 0.55)';
const EDGE_WIDTH = 0.05;
/** From the middle of a tower to its lamp, which stands to the right of it on the screen. */
const LAMP_ASIDE = { x: 0.44, z: -0.28 } as const;
const WARM = 'rgba(255, 190, 96, 0.1)';

/** The dark on a map, with a clear edge around everything that is lit, and the fires that stand on it. */
export class Darkness {
  readonly model = new Group();
  private readonly context: CanvasRenderingContext2D | null;
  private readonly texture: CanvasTexture;
  private readonly fires = new Fumes();
  private readonly due: number[];
  /** One beside each tower. */
  private readonly lamps = new Group();
  private painted = '';

  constructor(
    private readonly map: MapDef,
    private readonly dark: DarkDef,
  ) {
    const [width, height] = [map.width + 2 * MARGIN, map.height + 2 * MARGIN];
    const canvas = document.createElement('canvas');
    canvas.width = width * PIXELS_PER_TILE;
    canvas.height = height * PIXELS_PER_TILE;
    this.context = canvas.getContext('2d');
    this.texture = new CanvasTexture(canvas);
    this.texture.colorSpace = SRGBColorSpace;
    const cover = new Mesh(
      new PlaneGeometry(width, height).rotateX(-Math.PI / 2),
      new MeshBasicMaterial({ map: this.texture, transparent: true, depthWrite: false }),
    );
    // The camera looks along (-1, -1, -1), so from there it lies exactly over the ground that it belongs to.
    cover.position.set((map.width - 1) / 2 + HEIGHT, HEIGHT, (map.height - 1) / 2 + HEIGHT);
    // Below the markers for tiles and ranges, which must show in the dark.
    cover.renderOrder = -1;
    this.model.add(cover, this.fires.model, this.lamps);
    for (const { at } of dark.lights) {
      const fire = new Group().add(hearth(), flames());
      fire.position.set(at.x, 0, at.y);
      this.model.add(fire);
    }
    this.due = dark.lights.map(() => 0);
  }

  update(world: WorldView, seconds: number): void {
    this.dark.lights.forEach(({ at }, i) => {
      this.due[i] = this.fires.rise('fire', new Vector3(at.x, 0, at.y), this.due[i] ?? 0, seconds);
    });
    this.fires.update(seconds);
    const lights = lightsOn(world);
    const wanted = lights.map(({ at, radius }) => `${at.x},${at.y},${radius}`).join();
    if (wanted === this.painted) return;
    this.painted = wanted;
    this.paint(lights);
    this.lamps.clear();
    for (const { at, strong } of lights) {
      if (strong) continue;
      const lamp = new Group().add(post(), light());
      lamp.position.set(at.x + LAMP_ASIDE.x, 0, at.y + LAMP_ASIDE.z);
      this.lamps.add(lamp);
    }
  }

  private paint(lights: readonly Lit[]): void {
    const { context, map } = this;
    if (!context) return;
    const { width, height } = context.canvas;
    context.setTransform(1, 0, 0, 1, 0, 0);
    context.clearRect(0, 0, width, height);
    const middle = (MARGIN + 0.5) * PIXELS_PER_TILE;
    context.setTransform(PIXELS_PER_TILE, 0, 0, PIXELS_PER_TILE, middle, middle);
    // Soft towards the outside. Only its shadow is on the canvas, as the shape itself is far off.
    const away = 1000;
    context.shadowColor = DARK;
    context.shadowBlur = MARGIN * PIXELS_PER_TILE;
    context.shadowOffsetX = away * PIXELS_PER_TILE;
    context.fillStyle = '#000';
    const wide = MARGIN / 2;
    context.fillRect(-0.5 - wide - away, -0.5 - wide, map.width + 2 * wide, map.height + 2 * wide);
    context.shadowColor = 'transparent';

    const circles = (grow: number, color: string) => {
      context.fillStyle = color;
      context.beginPath();
      for (const { at, radius } of lights) {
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
    circles(-EDGE_WIDTH, WARM);
    this.texture.needsUpdate = true;
  }
}

/** Stones around crossed logs. */
const hearth = once(() => {
  const kit = new Kit();
  for (let i = 0; i < 10; i++) {
    const turn = (i / 5) * Math.PI;
    const color = i % 2 ? colors.stone : colors.darkStone;
    kit.rock([Math.cos(turn) * 0.36, 0.05, Math.sin(turn) * 0.36], 0.1, color, { seed: i });
  }
  for (let i = 0; i < 4; i++) {
    const turn = (i * Math.PI) / 2;
    const foot = [Math.cos(turn) * 0.25, 0.04, Math.sin(turn) * 0.25] as const;
    kit.log([...foot], [0, 0.16, 0], 0.045, colors.darkWood, { sides: 5 });
  }
  return kit;
});
const flames = glow(() =>
  new Kit()
    .cone([0, 0.08, 0], 0.19, 0.6, 0xff8a2a)
    .cone([0.09, 0.08, 0.06], 0.12, 0.42, 0xffd84a, undefined, 5)
    .cone([-0.05, 0.08, 0.11], 0.1, 0.32, 0xff6a2a, undefined, 5),
);

/** A lamp on a post, with a roof of wood. */
const post = once(() =>
  new Kit()
    .log([0, 0, 0], [0, 0.42, 0], 0.03, colors.darkWood, { sides: 5 })
    .cone([0, 0.6, 0], 0.13, 0.11, colors.wood),
);
const light = glow(() => new Kit().ball([0, 0.51, 0], 0.095, 0xffd884, [1, 1.1, 1]));
